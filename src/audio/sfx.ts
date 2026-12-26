export class GameAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private ambient: GainNode | null = null;
  private motor: OscillatorNode | null = null;
  private motorGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  muted = false;
  private started = false;

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.7;
  }

  async unlock(): Promise<void> {
    if (this.started) {
      if (this.ctx?.state === "suspended") await this.ctx.resume();
      return;
    }
    const Ctx = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.7;
    this.master.connect(this.ctx.destination);
    this.noiseBuffer = this.makeNoise(this.ctx);
    this.startAmbient();
    this.started = true;
    if (this.ctx.state === "suspended") await this.ctx.resume();
  }

  private makeNoise(ctx: AudioContext): AudioBuffer {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  private startAmbient(): void {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 480;
    this.ambient = this.ctx.createGain();
    this.ambient.gain.value = 0.045;
    src.connect(filter);
    filter.connect(this.ambient);
    this.ambient.connect(this.master);
    src.start();
  }

  private envGain(duration: number, peak = 0.2): GainNode | null {
    if (!this.ctx || !this.master) return null;
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    gain.connect(this.master);
    return gain;
  }

  private tone(freq: number, duration: number, type: OscillatorType, peak = 0.16, slideTo?: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, this.ctx.currentTime + duration);
    const gain = this.envGain(duration, peak);
    if (!gain) return;
    osc.connect(gain);
    osc.start();
    osc.stop(this.ctx.currentTime + duration + 0.02);
  }

  private noiseBurst(duration: number, peak: number, freq: number): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    const gain = this.envGain(duration, peak);
    if (!gain) return;
    src.connect(filter);
    filter.connect(gain);
    src.start();
    src.stop(this.ctx.currentTime + duration + 0.02);
  }

  click(): void {
    this.tone(620, 0.08, "triangle", 0.08);
  }

  stretch(amount: number): void {
    this.tone(180 + amount * 220, 0.05, "sawtooth", 0.03);
  }

  launch(): void {
    this.tone(140, 0.28, "sawtooth", 0.12, 420);
    this.noiseBurst(0.22, 0.12, 900);
  }

  splash(hard = false): void {
    this.noiseBurst(hard ? 0.28 : 0.16, hard ? 0.16 : 0.09, hard ? 500 : 800);
    this.tone(hard ? 90 : 140, 0.12, "sine", 0.06);
  }

  skip(): void {
    this.noiseBurst(0.12, 0.08, 1100);
    this.tone(320, 0.1, "triangle", 0.05, 180);
  }

  coin(): void {
    this.tone(880, 0.09, "square", 0.05);
    this.tone(1320, 0.12, "square", 0.04);
  }

  ring(): void {
    this.tone(520, 0.16, "triangle", 0.08, 880);
  }

  crash(): void {
    this.noiseBurst(0.3, 0.18, 280);
    this.tone(70, 0.25, "sawtooth", 0.08);
  }

  buy(): void {
    this.tone(440, 0.1, "triangle", 0.07);
    this.tone(660, 0.14, "triangle", 0.06);
  }

  finish(): void {
    this.tone(523, 0.16, "triangle", 0.08);
    this.tone(659, 0.18, "triangle", 0.08);
    this.tone(784, 0.28, "triangle", 0.09);
  }

  nitro(): void {
    this.tone(180, 0.3, "sawtooth", 0.08, 520);
  }

  setMotor(on: boolean, speed: number): void {
    if (!this.ctx || !this.master) return;
    if (on && !this.motor) {
      this.motor = this.ctx.createOscillator();
      this.motor.type = "sawtooth";
      this.motorGain = this.ctx.createGain();
      this.motorGain.gain.value = 0.0001;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 700;
      this.motor.connect(filter);
      filter.connect(this.motorGain);
      this.motorGain.connect(this.master);
      this.motor.start();
    }
    if (this.motor && this.motorGain) {
      const now = this.ctx.currentTime;
      this.motor.frequency.setTargetAtTime(70 + speed * 4.5, now, 0.08);
      this.motorGain.gain.setTargetAtTime(on ? 0.035 : 0.0001, now, 0.08);
    }
  }
}
