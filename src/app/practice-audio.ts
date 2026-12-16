// Generate the cues locally so starting a round never waits for an audio download.
export class PracticeAudio {
  private context?: AudioContext;
  private hiss?: AudioBufferSourceNode;
  private breathLevel?: GainNode;
  private noise?: AudioBuffer;
  private voice = false;

  start(): void {
    this.voice =
      typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';
    if (typeof AudioContext === 'undefined') return;
    try {
      this.context = new AudioContext();
      void this.context.resume().catch(() => {});
    } catch {
      // Voice cues and the visual timer can run independently of Web Audio.
    }
  }

  say(text: string): void {
    if (!this.voice) return;
    if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
    const cue = new SpeechSynthesisUtterance(text);
    cue.lang = 'en';
    cue.rate = 0.92;
    cue.volume = 0.6;
    speechSynthesis.speak(cue);
  }

  beep(): void {
    const ctx = this.context;
    if (!ctx) return;
    const tone = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    tone.frequency.value = 440;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    tone.connect(gain).connect(ctx.destination);
    tone.start(now);
    tone.stop(now + 0.21);
  }

  startHiss(seconds: number, muted: boolean): void {
    const ctx = this.context;
    if (!ctx) return;
    this.stopHiss();
    if (!this.noise) {
      this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const samples = this.noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    const source = ctx.createBufferSource();
    const warmth = ctx.createBiquadFilter();
    warmth.type = 'lowpass';
    warmth.Q.value = 0.45;
    const rumble = ctx.createBiquadFilter();
    rumble.type = 'highpass';
    rumble.frequency.value = 140;
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    // Shape an unpitched puff of air that gradually softens through the exhale.
    warmth.frequency.setValueAtTime(1450, now);
    warmth.frequency.exponentialRampToValueAtTime(680, now + seconds);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.12, now + Math.min(0.55, seconds / 3));
    gain.gain.linearRampToValueAtTime(0.065, now + seconds * 0.8);
    gain.gain.linearRampToValueAtTime(0, now + seconds);
    this.breathLevel = ctx.createGain();
    this.breathLevel.gain.value = muted ? 0 : 1;
    source.buffer = this.noise;
    source.loop = true;
    source
      .connect(rumble)
      .connect(warmth)
      .connect(gain)
      .connect(this.breathLevel)
      .connect(ctx.destination);
    source.start();
    source.stop(now + seconds);
    this.hiss = source;
  }

  muteBreath(muted: boolean): void {
    if (this.context && this.breathLevel) {
      this.breathLevel.gain.setTargetAtTime(muted ? 0 : 1, this.context.currentTime, 0.015);
    }
  }

  stopHiss(): void {
    this.breathLevel?.disconnect();
    this.breathLevel = undefined;
    this.hiss?.stop();
    this.hiss = undefined;
  }

  stop(): void {
    this.stopHiss();
    if (this.voice) speechSynthesis.cancel();
    this.voice = false;
    if (this.context) void this.context.close().catch(() => {});
    this.context = undefined;
    this.noise = undefined;
  }
}
