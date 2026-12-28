import type { DeltaResult, PointDelta } from './types';

export const MEANINGFUL_DELTA_MM = 0.5;

export type DeltaAxis = 'x' | 'y' | 'w';

export interface RoundedDeltaVector {
  x: number;
  y: number;
  w: number;
}

function isMeaningful(value: number): boolean {
  return Math.abs(value) >= MEANINGFUL_DELTA_MM;
}

function roundedComponent(value: number): number {
  if (!isMeaningful(value)) return 0;
  return Math.sign(value) * Math.round(Math.abs(value));
}

export function roundedDeltaVector(point: PointDelta): RoundedDeltaVector {
  return {
    x: roundedComponent(point.dx),
    y: roundedComponent(point.dy),
    w: roundedComponent(point.dw),
  };
}

function sameVector(a: RoundedDeltaVector, b: RoundedDeltaVector): boolean {
  return a.x === b.x && a.y === b.y && a.w === b.w;
}

function directionWord(axis: DeltaAxis, value: number): string {
  if (axis === 'x') return value > 0 ? 'longer' : 'shorter';
  if (axis === 'y') return value > 0 ? 'higher' : 'lower';
  return value > 0 ? 'wider' : 'narrower';
}

export function describeComponent(axis: DeltaAxis, value: number): string {
  const word = directionWord(axis, value);
  return `${Math.round(Math.abs(value))} mm ${word}`;
}

export function directionLabel(axis: DeltaAxis, value: number): string {
  if (!isMeaningful(value)) return 'unchanged';
  return directionWord(axis, value);
}

function joinItems(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0] ?? '';
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

function meaningfulItems(point: PointDelta): string[] {
  const items: string[] = [];
  if (isMeaningful(point.dx)) items.push(describeComponent('x', point.dx));
  if (isMeaningful(point.dy)) items.push(describeComponent('y', point.dy));
  if (isMeaningful(point.dw)) items.push(describeComponent('w', point.dw));
  return items;
}

function hasMeaningful(point: PointDelta): boolean {
  return isMeaningful(point.dx) || isMeaningful(point.dy) || isMeaningful(point.dw);
}

export function summarizeDelta(delta: DeltaResult, setupLabel?: string): string {
  const hoodsItems = meaningfulItems(delta.hoods);
  const dropsItems = meaningfulItems(delta.drops);
  const clampItems = meaningfulItems(delta.clamp);

  const hoodsVector = roundedDeltaVector(delta.hoods);
  const dropsVector = roundedDeltaVector(delta.drops);
  const dropsDiffer =
    hasMeaningful(delta.drops) && (hoodsItems.length === 0 || !sameVector(hoodsVector, dropsVector));

  const hoodsClause = hoodsItems.length > 0 ? `Hoods move ${joinItems(hoodsItems)}` : 'Hoods unchanged';
  const dropsClause = dropsItems.length > 0 ? `drops sit ${joinItems(dropsItems)}` : '';
  const prefix = setupLabel ? `${setupLabel}: ` : '';

  if (hoodsItems.length > 0 || dropsItems.length > 0) {
    if (dropsDiffer) {
      return `${prefix}${hoodsClause}; ${dropsClause}.`;
    }
    return `${prefix}${hoodsClause}.`;
  }

  if (clampItems.length > 0) {
    return `${prefix}Hoods and drops unchanged; stem clamp moves ${joinItems(clampItems)}.`;
  }
  return `${prefix}No meaningful change — hoods and drops match.`;
}
