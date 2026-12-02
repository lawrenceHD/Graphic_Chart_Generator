// The curved carousel of 15.jpg: the cards stand on the inside of a cylinder whose axis is behind the
// viewer's eye, so the centre card is the smallest and the cards grow and turn towards the edges. Angles are
// in degrees, 0 in front of the viewer, positive to the right.

/** Angle between two neighbouring cards: the A4 landscape cards nearly touch at this radius, as in the image. */
export const RING_STEP = 29;
/** The arc the cards are spread on: never less, so a short guideline does not wrap in view. */
const MIN_SPAN = 260;
/** Beyond this angle a card is behind the frame of the section: it fades out, then is hidden. */
const FADE_FROM = 92;
const HIDDEN_AT = 112;

/** Angle between neighbours for `count` cards: the step, widened when the cards are few. */
export function stepFor(count: number): number {
  if (count <= 0) return RING_STEP;
  return Math.max(RING_STEP, MIN_SPAN / count);
}

/**
 * Angle of the card `index` of `count` once the ring has turned by `phase` degrees: in [-span/2, span/2),
 * so a card leaving on one side comes back on the other, each card shown once.
 */
export function angleOf(index: number, count: number, phase: number): number {
  const step = stepFor(count);
  const span = step * Math.max(count, 1);
  const centre = (count - 1) / 2;
  const raw = (index - centre) * step + phase + span / 2;
  const wrapped = ((raw % span) + span) % span;
  return wrapped - span / 2;
}

/** Opacity of a card at `angle`: whole in view, fading towards the edge of the frame, then nothing. */
export function opacityAt(angle: number): number {
  const away = Math.abs(angle);
  if (away <= FADE_FROM) return 1;
  if (away >= HIDDEN_AT) return 0;
  return 1 - (away - FADE_FROM) / (HIDDEN_AT - FADE_FROM);
}

/** The card's place on the cylinder; radius and axis come from the stylesheet (--ring-r, --ring-c). */
export function transformAt(angle: number): string {
  const rounded = Math.round(angle * 100) / 100;
  return `translateZ(var(--ring-c)) rotateY(${String(rounded)}deg) translateZ(calc(var(--ring-r) * -1))`;
}
