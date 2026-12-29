const RADIUS = 0.15; // over the length
const SLICES = 25;
const AROUND = 22;
const NOSE = 0.08; // where the ogive starts, from -0.5 at the tail to 0.5 at the tip
const GROOVES = [3, 6];
const RINGS = 8;
const RING_GLYPHS = 22;

// Stable pseudo-random value in 0..1 for a pair of small integers.
const noise = (a, b) => Math.abs(Math.sin(a * 127.1 + b * 311.7) * 43758.5453) % 1;

const radiusAt = (along) => (along < NOSE ? RADIUS : RADIUS * Math.sqrt(Math.max(0, 1 - ((along - NOSE) / (0.5 - NOSE)) ** 2)) ** 1.25);

// A bullet as a solid of revolution covered in glyphs, seen from the side.
// Lengths are relative to the bullet; negative across is up; spin is in turns.
export function forEachBulletGlyph(spin, visit) {
  for (let slice = 0; slice < SLICES; slice++) {
    const along = slice / (SLICES - 1) - 0.5;
    const radius = radiusAt(along);
    const dark = GROOVES.includes(slice) ? 0.35 : 1;
    for (let i = 0; i < AROUND; i++) {
      const angle = ((i + (slice % 2) / 2) / AROUND + spin) * 2 * Math.PI;
      const facing = Math.cos(angle);
      if (facing < 0) continue;
      const up = -Math.sin(angle);
      // Light from above and in front, plus a thin rim below.
      const light = Math.max(0, 0.75 * up + 0.5 * facing) ** 1.4 + 0.12 + (up < -0.85 ? 0.3 : 0);
      visit(along, -up * radius, Math.min(1, light * dark), noise(slice, i));
    }
  }
}

// Vortex rings left behind, in bullet lengths from the tail.
export function forEachWakeGlyph(spin, visit) {
  for (let ring = 0; ring < RINGS; ring++) {
    const radius = RADIUS * (0.9 + ring * 0.34);
    const level = 0.62 * (1 - ring / RINGS) ** 1.3;
    for (let i = 0; i < RING_GLYPHS; i++) {
      const angle = (i / RING_GLYPHS + spin * 0.3 * (ring % 2 ? 1 : -1)) * 2 * Math.PI;
      const behind = 0.24 + ring * 0.3 + Math.cos(angle) * radius * 0.3;
      visit(behind, Math.sin(angle) * radius, level * (0.65 + 0.35 * Math.cos(angle)), noise(ring + 50, i), ring);
    }
  }
}
