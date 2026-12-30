// One clock at 120bpm. Everything that pulses reads it.
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clock = { t: 0, beats: 0, rate: 1, pulse: 0, level: 1 };
export function tick(dt) {
  clock.t += dt;
  const before = Math.floor(clock.beats);
  clock.beats += dt * 2 * clock.rate; // 120bpm = 2 beats a second
  const ph = clock.beats % 1;
  // 45ms attack, slow decay
  clock.pulse = reduced ? 0 : (ph < .09 ? ph / .09 : Math.exp(-(ph - .09) * 4.2)) * clock.level;
  return Math.floor(clock.beats) !== before;
}
