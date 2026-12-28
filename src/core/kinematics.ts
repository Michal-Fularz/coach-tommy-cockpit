import type {
  CockpitSetup,
  DeltaResult,
  HandlebarSpec,
  Point3D,
  PointDelta,
  SetupKinematics,
  SteererSegments,
  Widths,
} from './types';

export const D_TUBE = 23.8;
export const DROP_GRIP_DX = 30;
export const TOPS_FRACTION = 0.6;
export const Z_CLAMP_MAX = 45;
export const Z_CLAMP_FRAC = 0.25;
export const DROP_TAIL_DX = 120;

const DEG_TO_RAD = Math.PI / 180;

export function normalizeWidths(bar: HandlebarSpec): Widths {
  const tanFlare = Math.tan(bar.flareDeg * DEG_TO_RAD);
  let hoodCcMm: number;
  switch (bar.widthMode) {
    case 'hood-cc':
      hoodCcMm = bar.widthMm;
      break;
    case 'oo':
      hoodCcMm = bar.widthMm - D_TUBE;
      break;
    case 'drop-cc':
      hoodCcMm = bar.widthMm - 2 * bar.dropMm * tanFlare;
      break;
  }
  const dropsCcMm = hoodCcMm + 2 * bar.dropMm * tanFlare;
  return {
    hoodCcMm,
    hoodOoMm: hoodCcMm + D_TUBE,
    dropsCcMm,
    dropsOoMm: dropsCcMm + D_TUBE,
  };
}

export function computeSetup(setup: CockpitSetup, htaDeg: number): SetupKinematics {
  const { stem, bar } = setup;
  const widths = normalizeWidths(bar);

  const htaRad = htaDeg * DEG_TO_RAD;
  const stemElevRad = (90 - htaDeg + stem.angleDeg) * DEG_TO_RAD;
  const flareRad = bar.flareDeg * DEG_TO_RAD;
  const backsweepRad = bar.backsweepDeg * DEG_TO_RAD;

  const stackAlongSteererMm = stem.dustCapMm + stem.spacersMm + stem.clampStackMm / 2;

  const steerer: Point3D = {
    x: -stackAlongSteererMm * Math.cos(htaRad),
    y: stackAlongSteererMm * Math.sin(htaRad),
    z: 0,
  };

  const clamp: Point3D = {
    x: steerer.x + stem.lengthMm * Math.cos(stemElevRad),
    y: steerer.y + stem.lengthMm * Math.sin(stemElevRad),
    z: 0,
  };

  const halfHoodWidth = widths.hoodCcMm / 2;
  const clampHalfWidth = Math.min(Z_CLAMP_MAX, Z_CLAMP_FRAC * halfHoodWidth);
  const sweptTopsSpan = halfHoodWidth - clampHalfWidth;
  const tanBacksweep = Math.tan(backsweepRad);
  const tanFlare = Math.tan(flareRad);

  const clampZoneEnd: Point3D = {
    x: clamp.x,
    y: clamp.y,
    z: clampHalfWidth,
  };

  const shoulder: Point3D = {
    x: clamp.x - sweptTopsSpan * tanBacksweep,
    y: clamp.y + bar.riseMm,
    z: halfHoodWidth,
  };

  const tops: Point3D = {
    x: clamp.x - TOPS_FRACTION * sweptTopsSpan * tanBacksweep,
    y: clamp.y + bar.riseMm,
    z: clampHalfWidth + TOPS_FRACTION * sweptTopsSpan,
  };

  const hoods: Point3D = {
    x: clamp.x + bar.reachMm,
    y: clamp.y + bar.riseMm,
    z: halfHoodWidth,
  };

  const drops: Point3D = {
    x: clamp.x + bar.reachMm - DROP_GRIP_DX,
    y: clamp.y + bar.riseMm - bar.dropMm,
    z: halfHoodWidth + bar.dropMm * tanFlare,
  };

  const dropTail: Point3D = {
    x: clamp.x + bar.reachMm - DROP_TAIL_DX,
    y: clamp.y + bar.riseMm - bar.dropMm,
    z: drops.z,
  };

  return {
    widths,
    htaRad,
    stemElevRad,
    stackAlongSteererMm,
    steerer,
    clamp,
    clampZoneEnd,
    shoulder,
    tops,
    hoods,
    drops,
    dropTail,
  };
}

export function computeSteererSegments(setup: CockpitSetup, htaDeg: number): SteererSegments {
  const htaRad = htaDeg * DEG_TO_RAD;
  const pointAt = (distanceMm: number): Point3D => {
    const x = -distanceMm * Math.cos(htaRad);
    const y = distanceMm * Math.sin(htaRad);
    return {
      x: Object.is(x, -0) ? 0 : x,
      y: Object.is(y, -0) ? 0 : y,
      z: 0,
    };
  };
  const dustEndDistance = setup.stem.dustCapMm;
  const spacersEndDistance = dustEndDistance + setup.stem.spacersMm;
  const clampEndDistance = spacersEndDistance + setup.stem.clampStackMm;
  return {
    origin: pointAt(0),
    dustEnd: pointAt(dustEndDistance),
    spacersEnd: pointAt(spacersEndDistance),
    clampEnd: pointAt(clampEndDistance),
  };
}

function pointDelta(a: Point3D, b: Point3D): PointDelta {
  const dw = 2 * (b.z - a.z);
  return {
    dx: b.x - a.x,
    dy: b.y - a.y,
    dw: dw === 0 ? 0 : dw,
  };
}

export function computeDelta(a: SetupKinematics, b: SetupKinematics): DeltaResult {
  return {
    clamp: { dx: b.clamp.x - a.clamp.x, dy: b.clamp.y - a.clamp.y, dw: 0 },
    tops: pointDelta(a.tops, b.tops),
    hoods: pointDelta(a.hoods, b.hoods),
    drops: pointDelta(a.drops, b.drops),
  };
}
