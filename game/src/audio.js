// Original synthesized match audio: whistle, kicks, saves and crowd swells.
export function createAudio() {
  let context = null, master = null, muted = false;
  function unlock() {
    if (context) { context.resume(); return; }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    context = new AudioCtor();
    master = context.createGain();
    master.gain.value = 0.16;
    master.connect(context.destination);
  }
  function tone(frequency, seconds, type = 'sine', gain = 0.5, slide = 0) {
    if (!context || muted) return;
    const now = context.currentTime;
    const osc = context.createOscillator(), amp = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, frequency + slide), now + seconds);
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(amp).connect(master);
    osc.start(now); osc.stop(now + seconds + 0.02);
  }
  function noise(seconds, gain = 0.4, frequency = 900) {
    if (!context || muted) return;
    const frames = Math.floor(context.sampleRate * seconds);
    const buffer = context.createBuffer(1, frames, context.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < frames; i++) { last = last * 0.72 + (Math.random() * 2 - 1) * 0.28; data[i] = last; }
    const source = context.createBufferSource(), filter = context.createBiquadFilter(), amp = context.createGain();
    source.buffer = buffer; filter.type = 'bandpass'; filter.frequency.value = frequency; filter.Q.value = 0.55;
    amp.gain.setValueAtTime(gain, context.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, context.currentTime + seconds);
    source.connect(filter).connect(amp).connect(master);
    source.start();
  }
  return {
    unlock,
    toggleMute() { muted = !muted; return muted; },
    kick(power = 0.5) { tone(95 + power * 55, 0.12, 'sine', 0.75, -45); noise(0.07, 0.18, 420); },
    pass() { tone(150, 0.08, 'triangle', 0.35, -55); },
    tackle() { noise(0.16, 0.42, 260); tone(72, 0.16, 'sine', 0.5, -25); },
    save() { noise(0.22, 0.5, 650); tone(210, 0.18, 'triangle', 0.32, 120); },
    post() { tone(1180, 0.42, 'sine', 0.42, -180); },
    whistle(long = false) {
      const blasts = long ? [0, 0.28, 0.62] : [0];
      for (const delay of blasts) setTimeout(() => tone(2350, long && delay > 0.5 ? 0.55 : 0.2, 'square', 0.12), delay * 1000);
    },
    goal() { noise(2.4, 0.95, 1050); [392, 494, 587, 784].forEach((f, i) => setTimeout(() => tone(f, 0.42, 'triangle', 0.34), i * 115)); },
    crowd(intensity = 0.25) { noise(0.8, intensity, 820); },
  };
}
