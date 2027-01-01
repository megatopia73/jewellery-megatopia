// Opt-in synthesized foley. A filtered noise bed and short resonant transients.
let ctx: AudioContext;
let master: GainNode;
export function setAudio(on: boolean) {
  if (!on) {
    ctx?.suspend();
    return;
  }
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.32;
    master.connect(ctx.destination);
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 146;
    filter.Q.value = 2;
    src.buffer = buffer;
    src.loop = true;
    src.connect(filter).connect(master);
    src.start();
  }
  ctx.resume();
  sound("glass");
}
export function sound(mode: "glass" | "click" | "pull" | "move") {
  if (ctx?.state !== "running") return;
  const now = ctx.currentTime,
    settings = {
      glass: [1842, 2.3, 0.077],
      click: [872, 0.06, 0.074],
      pull: [98, 1.35, 0.24],
      move: [82, 0.83, 0.18],
    };
  const [pitch, duration, volume] = settings[mode];
  for (const ratio of [1, 2.028, 4.51]) {
    const src = ctx.createOscillator(),
      env = ctx.createGain();
    src.frequency.value = pitch * ratio;
    if (mode === "move" || mode === "pull")
      src.frequency.exponentialRampToValueAtTime(
        pitch * ratio * 0.52,
        now + duration,
      );
    env.gain.setValueAtTime(0, now);
    env.gain.linearRampToValueAtTime(
      volume / ratio,
      now + (mode === "move" ? 0.25 : 0.004),
    );
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(env).connect(master);
    src.start();
    src.stop(now + duration);
  }
}
