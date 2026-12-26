// Local recordings and synthesized interface sounds. Game logic never waits for audio.
const sfx = (() => {
  const clips = {
    start: ["card-fan-1", 0.75],
    event: ["confirmation_001", 0.56],
    monopoly: ["chips-stack-1", 0.88],
    win: ["confirmation_003", 0.78],
    loss: ["error_004", 0.54],
    shake: ["dice-shake-1", 0.54],
    grab: ["dice-grab-1", 0.64],
    roll: ["dice-throw-1", 0.82],
    bounce: ["dice-throw-2", 0.54],
    stepA: ["chip-lay-1", 0.24],
    stepB: ["chip-lay-2", 0.34],
    purchase: ["chips-handle-2", 0.88],
    card: ["card-slide-1", 0.52],
  };
  const buffers = new Map();
  const active = new Map();
  let pendingStart = false;
  let context, master;
  let lastStep = -1,
    lastCoin = -1,
    alternate = false;
  const volume = () => {
    const value = Number(db.sfxVolume);
    return value >= 0 && value <= 100 ? value : 60;
  };
  function enable() {
    if (db.sfx === "off" || !window.AudioContext) return;
    if (!context) {
      try {
        context = new AudioContext();
        master = context.createGain();
        master.gain.value = volume() / 100;
        master.connect(context.destination);
      } catch {
        return;
      }
      for (const [key, [file]] of Object.entries(clips)) {
        fetch("assets/sfx/" + file + ".wav")
          .then((r) => r.arrayBuffer())
          .then((data) => context.decodeAudioData(data))
          .then((buffer) => {
            buffers.set(key, buffer);
            if (key === "start" && pendingStart) {
              pendingStart = false;
              play("start");
            }
          })
          .catch(() => {}); // A missing clip only silences that effect.
      }
    }
    if (context.state !== "running") context.resume().catch(() => {});
  }
  function stop(...keep) {
    pendingStart = false;
    for (const [source, key] of active)
      if (!keep.includes(key)) {
        source.stop();
        active.delete(source);
      }
    lastStep = lastCoin = -1;
  }
  function tone(key, hz, delay, duration, level, tail = hz) {
    const when = context.currentTime + delay;
    const source = context.createOscillator(),
      envelope = context.createGain();
    source.frequency.setValueAtTime(hz, when);
    source.frequency.exponentialRampToValueAtTime(tail, when + duration);
    envelope.gain.setValueAtTime(0, when);
    envelope.gain.linearRampToValueAtTime(level, when + 0.008);
    envelope.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    source.connect(envelope).connect(master);
    active.set(source, key);
    source.onended = () => active.delete(source);
    source.start(when);
    source.stop(when + duration);
  }
  function play(key) {
    if (
      db.sfx === "off" ||
      !volume() ||
      document.hidden ||
      context?.state !== "running"
    )
      return;
    if (key === "ting") {
      tone(key, 1046.5, 0, 0.48, 0.11);
      tone(key, 2093, 0, 0.48, 0.035);
      return;
    }
    if (key === "coins") {
      // A single card can collect from several players in the same frame.
      if (context.currentTime - lastCoin < 0.22) return;
      lastCoin = context.currentTime;
      // Short, slightly inharmonic metal impacts.
      for (const [time, hz] of [
        [0, 1660],
        [0.105, 2160],
        [0.215, 2430],
      ]) {
        tone(key, hz, time, 0.3, 0.068);
        tone(key, hz * 1.54, time, 0.14, 0.029);
        tone(key, 590, time, 0.055, 0.07, 380);
      }
      return;
    }
    if (key === "debit") {
      // Two falling tones with a soft lower resonance.
      tone(key, 389, 0, 0.43, 0.12, 321);
      tone(key, 311, 0.17, 0.57, 0.145, 212);
      tone(key, 155.5, 0.17, 0.55, 0.08, 106);
      return;
    }
    if (key === "step") {
      // Leave space between taps on long journeys and accelerated bot turns.
      if (context.currentTime - lastStep < 0.14) return;
      lastStep = context.currentTime;
      alternate = !alternate;
      key = alternate ? "stepA" : "stepB";
    }
    const buffer = buffers.get(key);
    if (!buffer) {
      if (key === "start") pendingStart = true;
      return;
    }
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    gain.gain.value = clips[key][1];
    source.connect(gain).connect(master);
    active.set(source, key);
    source.onended = () => active.delete(source);
    source.start();
  }
  function setEnabled(on) {
    db.sfx = on ? "on" : "off";
    if (on) enable();
    else stop();
  }
  function setVolume(value) {
    db.sfxVolume = value;
    if (master) master.gain.value = volume() / 100;
  }
  document.addEventListener?.("visibilitychange", () => {
    if (document.hidden) stop();
  });
  document.addEventListener?.(
    "click",
    () => {
      if (context && context.state !== "running") enable();
    },
    true,
  );
  return { enable, play, stop, volume, setEnabled, setVolume };
})();
