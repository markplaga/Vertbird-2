import { resonance } from "./dynamics.mjs";

// Generate mechanical harmonics and blade noise on the audio clock.
// Parameter smoothing keeps the sound continuous between rendered frames.
export function motorGraph(ctx) {
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  function level(value, output = master) {
    const node = ctx.createGain();
    node.gain.value = value;
    node.connect(output);
    return node;
  }
  function tone(type, volume, output) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.connect(level(volume, output));
    osc.start();
    return osc.frequency;
  }
  const body = ctx.createBiquadFilter();
  body.type = "lowpass";
  body.frequency.value = 1700;
  body.connect(master);
  const motor = tone("sawtooth", 0.21, body);
  const whine = tone("triangle", 0.115, body);
  const noise = ctx.createBufferSource();
  noise.buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const samples = noise.buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  noise.loop = true;
  noise.start();
  function band(hz, q, output) {
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = hz;
    filter.Q.value = q;
    noise.connect(filter).connect(output);
    return filter.frequency;
  }
  const blades = level(0.32);
  const airflow = band(600, 0.8, blades);
  const bladeRate = tone("sine", 0.29, blades.gain);
  const rattle = level(0);
  const knocks = level(0.45, rattle);
  band(1550, 1.7, knocks);
  const imbalance = tone("square", 0.45, knocks.gain);
  return (power, enabled) => {
    const now = ctx.currentTime;
    function smooth(param, value) {
      param.setTargetAtTime(value, now, 0.025);
    }
    smooth(master.gain, enabled && power > 0.005 ? 0.85 * Math.sqrt(power) : 0);
    smooth(motor, 55 + 320 * power);
    smooth(whine, 125 + 1020 * power);
    smooth(airflow, 300 + 1150 * power);
    smooth(bladeRate, 60 * power);
    smooth(imbalance, 30 * power);
    smooth(rattle.gain, 0.78 * resonance(power));
  };
}

export function setupMotor(button, onStart) {
  let ctx,
    update,
    muted = false,
    started = false,
    previous = -1;
  const prompt = document.getElementById("startMotor");
  function status() {
    const audible = ctx?.state === "running" && !muted;
    button.setAttribute("aria-pressed", String(audible));
    button.title = audible ? "Mute motor" : "Enable motor sound";
    button.setAttribute("aria-label", button.title);
    button
      .querySelector("path")
      .setAttribute(
        "d",
        audible ? "M15 8q4 4 0 8M18 5q7 7 0 14" : "M15 9l6 6m0-6-6 6",
      );
    prompt.hidden = muted || audible;
    if (started && !audible) prompt.textContent = "Tap to enable sound";
  }
  function unlock() {
    if (!started) {
      started = true;
      onStart();
    }
    if (muted) return;
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        update = motorGraph(ctx);
        ctx.onstatechange = status;
      }
      if (ctx.state !== "running") ctx.resume().then(status).catch(status);
    } catch {
      prompt.textContent = "Audio unavailable";
    }
    status();
  }
  button.onclick = () => {
    if (!muted && ctx?.state === "running") {
      muted = true;
      update(previous < 0 ? 0 : previous, false);
      status();
    } else {
      muted = false;
      previous = -1;
      unlock();
    }
  };
  for (const event of ["pointerdown", "touchend", "keydown", "click"]) {
    window.addEventListener(
      event,
      (e) => {
        if (
          e.isTrusted &&
          !button.contains(e.target) &&
          (!started || (!muted && ctx?.state !== "running"))
        )
          unlock();
      },
      true,
    );
  }
  status();
  return (power) => {
    if (!update || Math.abs(power - previous) < 0.00001) return;
    previous = power;
    update(power, !muted);
  };
}
