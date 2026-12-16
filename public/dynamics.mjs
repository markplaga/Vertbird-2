// Lengths in scene units, angles in radians, time in seconds.
export const cm = 7.5,
  hinge = 0.87,
  axle = 0.43;
export const home = -0.78;
const requested =
  typeof location === "undefined"
    ? 60
    : Number(new URLSearchParams(location.search).get("boom"));
export const radius =
  ([50, 53.34, 55, 60, 65, 70].includes(requested) ? requested : 60) / cm;
const limit = hinge - axle + radius * Math.sin((42 * Math.PI) / 180);
export function initial() {
  return {
    bend: 0,
    bendRate: 0,
    angle: home,
    h: 1.5,
    speed: 0,
    lift: 0,
    pitch: 0,
    power: 0.5,
  };
}
export function step(s, dt, throttle, stick, loaded, minimum) {
  const n = Math.ceil(dt * 120);
  for (let i = 0; i < n; i++) {
    const t = dt / n;
    // Drive spring and motor take longer to wind down than to spin up.
    s.power +=
      (throttle - s.power) *
      (1 - Math.exp(-t / (throttle > s.power ? 0.16 : 0.23)));
    s.pitch += (stick - s.pitch) * (1 - Math.exp(-15 * t));
    const tilt = s.pitch * 0.38;
    const rise = s.h + axle - hinge;
    const r = Math.sqrt(span(s.bend) ** 2 - rise ** 2);
    const gravity = 981 / cm;
    const thrust = (gravity * (s.power / 0.5) ** 2) / (loaded ? 1.09 : 1);
    // Hinge torque includes the pull toward horizontal during fast orbits.
    const vertical =
      (thrust * Math.cos(tilt) - gravity) * (r / radius) ** 2 -
      rise * ((s.speed * r) / radius) ** 2;
    s.lift +=
      t * (vertical * 0.45 - 2.8 * s.lift - 0.55 * s.lift * Math.abs(s.lift));
    s.h += s.lift * t;
    if (s.h < minimum) {
      s.h = minimum;
      s.lift = Math.max(0, s.lift);
    }
    if (s.h > limit) {
      s.h = limit;
      s.lift = Math.min(0, s.lift);
    }
    // Excess rotor lift loads the strip. Centrifugal tension limits its bow.
    // Coefficients are estimates, not measured material properties.
    const excess = (thrust * Math.cos(tilt)) / gravity - 1;
    const load = Math.max(-0.12, Math.min(1, excess / 2.65));
    const target =
      (0.54 * load * (radius / 8) ** 1.4) / (1 + 0.12 * s.speed ** 2);
    const omega = (23 * 8) / radius;
    s.bendRate +=
      t * (omega ** 2 * (target - s.bend) - 1.08 * omega * s.bendRate);
    s.bend += t * s.bendRate;
    const grounded = s.h <= minimum + 0.005;
    const drive = grounded ? 0 : (thrust * Math.sin(tilt)) / r;
    s.speed +=
      t *
      (drive +
        (2 * s.speed * rise * s.lift) / (r * r) -
        (grounded ? 19 : 1.15) * s.speed -
        1.25 * s.speed * Math.abs(s.speed));
    s.angle += t * s.speed;
  }
}

// The boom is an inextensible circular arc. A is half the change in
// tangent angle, so the chord is L sin(A)/A. Positive A bows below it.
function sinc(a) {
  return Math.abs(a) < 1e-6 ? 1 : Math.sin(a) / a;
}
export function span(bend) {
  return radius * sinc(bend);
}
export function sectionAt(u, bend) {
  const length = radius * u * sinc(u * bend);
  const a = (u - 1) * bend;
  return [length * Math.sin(a), length * Math.cos(a)];
}
