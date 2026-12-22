// The SmartyGym training sounds, shared by the Workout Timer tool and the
// workout player so both sound exactly the same. Every sound is synthesised
// on the spot: no files to download, and it mixes with the member's music.
let ctx: AudioContext | null = null;

export type TimerCue = "tick" | "go" | "end" | "set" | "finish";

type Tone = { freq: number; at: number; dur: number; peak: number; type?: OscillatorType };

const CUES: Record<TimerCue, Tone[]> = {
  // 3, 2, 1 countdown.
  tick: [{ freq: 880, at: 0, dur: 0.12, peak: 0.32, type: "triangle" }],
  // Work starts.
  go: [
    { freq: 1320, at: 0, dur: 0.5, peak: 0.36 },
    { freq: 660, at: 0, dur: 0.5, peak: 0.14, type: "triangle" },
  ],
  // Timed work is over.
  end: [
    { freq: 988, at: 0, dur: 0.16, peak: 0.34 },
    { freq: 659, at: 0.17, dur: 0.34, peak: 0.34 },
  ],
  // A set was completed.
  set: [
    { freq: 659, at: 0, dur: 0.09, peak: 0.22, type: "triangle" },
    { freq: 988, at: 0.09, dur: 0.16, peak: 0.22, type: "triangle" },
  ],
  // The whole session or timer is done.
  finish: [
    { freq: 784, at: 0, dur: 0.14, peak: 0.3 },
    { freq: 988, at: 0.14, dur: 0.14, peak: 0.3 },
    { freq: 1175, at: 0.28, dur: 0.14, peak: 0.3 },
    { freq: 1568, at: 0.42, dur: 0.5, peak: 0.32 },
  ],
};

/** Which sound a countdown makes when it reaches `secondsLeft`. */
export function countdownCue(secondsLeft: number): "tick" | "zero" | null {
  if (secondsLeft <= 0) return "zero";
  return secondsLeft <= 3 ? "tick" : null;
}

function audio(): AudioContext | null {
  try {
    if (typeof window === "undefined") return null;
    if (!ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
      try {
        // iPhone: play alongside the member's music instead of pausing it.
        const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
        if (session) session.type = "ambient";
      } catch {
        /* not supported */
      }
    }
    if (ctx.state !== "running") void ctx.resume().catch(() => {});
    return ctx;
  } catch {
    return null;
  }
}

/** Call from a tap (Start / sound switch): phones only allow audio after one. */
export function unlockTimerBeep() {
  audio();
}

export function playTimerCue(cue: TimerCue) {
  const c = audio();
  if (!c) return;
  try {
    const now = c.currentTime + 0.01;
    for (const tone of CUES[cue]) {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = tone.type ?? "sine";
      osc.frequency.value = tone.freq;
      osc.connect(gain);
      gain.connect(c.destination);
      const start = now + tone.at;
      // Short fade in and out so every sound is clean, with no click.
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(tone.peak, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + tone.dur);
      osc.start(start);
      osc.stop(start + tone.dur + 0.03);
    }
  } catch {
    /* audio unavailable */
  }
}
