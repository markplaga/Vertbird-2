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
const restHeight = 1.5;
// Calibrate the motor for a stationary unloaded hover at the starting height.
const hoverFactor = Math.sqrt(1 - ((restHeight + axle - hinge) / radius) ** 2);
export function tipFrame(s) {
  const rise = s.h + axle - hinge;
  const reach = span(s.bend);
  const r = Math.sqrt(reach ** 2 - rise ** 2);
  const elevation = Math.atan2(rise, r);
  // The arc's tangent at u=1 is one half-bend above the chord.
  const bank = elevation + s.bend;
  const tilt = s.pitch * 0.38;
  const side = Math.cos(tilt);
  return {
    rise,
    r,
    reach,
    elevation,
    bank,
    tilt,
    forward: Math.sin(tilt),
    up: side * Math.cos(bank),
    inward: side * Math.sin(bank),
  };
}
export function initial() {
  return {
    rotorPhase: 0,
    bend: 0,
    bendRate: 0,
    angle: home,
    h: restHeight,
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
    const previousPower = s.power;
    s.power +=
      (throttle - s.power) *
      (1 -
        Math.exp(
          -t / (throttle > s.power ? (s.power < 0.35 ? 0.52 : 0.16) : 0.23),
        ));
    s.rotorPhase =
      (s.rotorPhase + t * 30 * Math.PI * (previousPower + s.power)) %
      (2 * Math.PI);
    s.pitch += (stick - s.pitch) * (1 - Math.exp(-15 * t));
    const { rise, r, reach, up, inward, forward, tilt } = tipFrame(s);
    const gravity = 981 / cm;
    const thrust =
      (gravity * hoverFactor * (s.power / 0.5) ** 2) / (loaded ? 1.09 : 1);
    // Both upward and inward force produce hinge torque. The boom reacts
    // the component parallel to the chord, so there is no free radial drift.
    const torque =
      r * (thrust * up - gravity) + rise * (thrust * inward - r * s.speed ** 2);
    const vertical = (torque * r) / reach ** 2;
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
    const excess = (thrust * Math.cos(tilt)) / (gravity * hoverFactor) - 1;
    const load = Math.max(-0.12, Math.min(1, excess / 2.65));
    const target =
      (0.54 * load * (radius / 8) ** 1.4) / (1 + 0.12 * s.speed ** 2);
    const omega = (23 * 8) / radius;
    s.bendRate +=
      t * (omega ** 2 * (target - s.bend) - 1.08 * omega * s.bendRate);
    s.bend += t * s.bendRate;
    const grounded = s.h <= minimum + 0.005;
    const drive = grounded ? 0 : (thrust * forward) / r;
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

// A lightly balanced rotor excites the flexible mount most during run-up.
export function resonance(power) {
  const x = Math.max(0, Math.min(1, power / 0.48));
  return 16 * x * x * (1 - x) * (1 - x);
}
export function vibratingPose(s) {
  const amount = resonance(s.power);
  if (!amount) return s;
  const phase = s.rotorPhase;
  const roll = 0.061 * amount * Math.sin(phase);
  const rock = 0.044 * amount * Math.cos(phase);
  return {
    ...s,
    angle: s.angle + (0.063 * amount * Math.sin(phase + 0.45)) / radius,
    h: s.h + 0.31 * Math.abs(roll) + 0.48 * Math.abs(rock),
    bend: s.bend + roll,
    pitch: s.pitch + rock / 0.38,
  };
}
