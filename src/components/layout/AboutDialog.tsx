import { Modal } from './Modal';

export function AboutDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="About Coach Tommy Cockpit"
      eyebrow="How the blueprint works"
      size="lg"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-border-strong bg-card px-3.5 text-xs font-semibold text-ink hover:bg-bg"
        >
          Close
        </button>
      }
    >
      <div className="space-y-4 text-sm leading-relaxed text-ink">
        <p>
          Measure twice, buy once. Coach Tommy Cockpit shows where your clamp, tops, hoods and
          drops actually land when you swap a stem, handlebar or spacer stack — before you turn a
          single hex bolt. Everything runs in your browser; no accounts, no tracking, no cloud.
        </p>

        <section className="space-y-1.5">
          <h3 className="eyebrow text-muted">Three orthographic planes</h3>
          <ul className="list-disc space-y-1 pl-5 text-muted">
            <li>
              <strong className="text-ink">Side · Reach × Stack</strong> — steerer angle, dust cap,
              spacers, stem clamp and stem body, bar profile from clamp to hoods, drops and tail.
            </li>
            <li>
              <strong className="text-ink">Top · Reach × Width</strong> — stem reach, swept tops,
              shoulders, hood width and flared drop footprint, mirrored left/right.
            </li>
            <li>
              <strong className="text-ink">Front · Rider POV</strong> — width × stack: rise, hood
              width, drop width and drop height, mirrored left/right.
            </li>
          </ul>
        </section>

        <section className="space-y-1.5">
          <h3 className="eyebrow text-muted">Model assumptions</h3>
          <ul className="list-disc space-y-1 pl-5 text-muted">
            <li>
              <strong className="text-ink">Single-bike mode:</strong> one shared head-tube angle
              (65°–76°) anchored at the top-centre of the head tube (0, 0, 0); +X reach forward,
              +Y stack up, +Z rider&apos;s right.
            </li>
            <li>
              <strong className="text-ink">Two-bike BB-aligned mode (Setup C):</strong> aligns Bike
              1 (A &amp; B) and Bike 2 (C) at the <strong className="text-ink">bottom bracket</strong>{' '}
              (0, 0, 0) by placing each bike&apos;s head-tube top at its Frame Reach &amp; Frame
              Stack with its own head-tube angle. This compares hand positions relative to your
              feet and assumes comparable saddle position relative to the BB on both bikes. Views
              stay zoomed tightly to the cockpits for legibility on mobile (no full-bike
              silhouette).
            </li>
            <li>
              Width inputs are normalised to <strong className="text-ink">Hood C-C</strong>: O-O
              inputs subtract 23.8 mm (grip-tube OD); drop-end inputs subtract 2 × drop × tan(flare).
            </li>
            <li>
              Flare accumulates linearly over the full drop; top sweep (back or forward) shifts
              shoulders and tops only; rise lifts tops, hoods and drops together. Bar tilt and
              separate drop outsweep are not modelled.
            </li>
            <li>
              <strong className="text-ink">Lever / hood reach offsets (optional estimate):</strong>{' '}
              off by default (0 mm, bare tube). Enabling a lever preset or custom offset (0–20 mm)
              shifts Hoods X forward only — Clamp, Tops, Drops and widths stay unchanged. Actual
              hand position varies with handlebar bend and lever clamp height.
            </li>
            <li>
              Integrated cockpits are fixed presets using the brand&apos;s effective stem
              length/angle and bar geometry; editing a stem or bar field detaches to custom.
            </li>
          </ul>
        </section>

        <section className="space-y-1.5">
          <h3 className="eyebrow text-muted">Catalog provenance</h3>
          <p className="text-muted">
            Catalog entries (handlebars, stems, integrated cockpits, and bike frame presets) carry
            a source link, model year/SKU, and verification date. Numbers are nominal starting
            points — measure your own parts before ordering, cutting a steerer or torquing a
            carbon bar. Where a manufacturer does not publish a value (e.g. top sweep, integrated
            clamp stack), the preset note says so and uses a nominal value. The 2023 Accent
            Cyclone Disc frame preset provides verified frame geometry only; Accent&apos;s
            integrated cockpit stays omitted from the cockpit catalog because its effective stem
            angle is unpublished.
          </p>
        </section>

        <section className="space-y-1.5">
          <h3 className="eyebrow text-muted">Shortcuts &amp; accessibility</h3>
          <ul className="list-disc space-y-1 pl-5 text-muted">
            <li>
              Drag the blueprint to pan, pinch to zoom, double-click or double-tap to return to{' '}
              <strong className="text-ink">Fit all</strong>. Zoom and Fit only change the viewBox —
              never the numbers.
            </li>
            <li>
              <strong className="text-ink">Esc</strong> closes dialogs, menus and marker tooltips.
              The delta table and summary are the keyboard/screen-reader equivalent of the
              diagrams.
            </li>
            <li>
              Colour is never the only cue: setup A uses a circle + solid line, B a diamond +
              long dash, C a triangle + dotted line, with letter badges and direct labels.
            </li>
          </ul>
        </section>

        <img
          src={`${import.meta.env.BASE_URL}assets/hero.jpg`}
          alt="Coach Tommy Random in his sunlit workshop comparing road and gravel drop handlebars with calipers"
          loading="lazy"
          className="w-full rounded-xl border border-border object-cover"
        />

        <p className="text-xs text-muted">
          Open-source MIT tool by Michał Fularz · part of the Coach Tommy Random family.
        </p>
      </div>
    </Modal>
  );
}
