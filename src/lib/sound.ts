// Web Audio API Sound Synthesizer for 1080° Snowboarding

class SoundEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;

  // Persistent audio nodes for dynamic continuous sounds
  private carveNoiseNode: AudioBufferSourceNode | null = null;
  private carveGainNode: GainNode | null = null;
  private carveFilterNode: BiquadFilterNode | null = null;

  private windGainNode: GainNode | null = null;
  private windFilterNode: BiquadFilterNode | null = null;

  private musicInterval: number | null = null;
  private musicPlaying: boolean = false;

  constructor() {
    // Lazy init audio context on user interaction
  }

  private initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (muted && this.musicInterval) {
      this.stopMusic();
    }
  }

  public getMuted() {
    return this.isMuted;
  }

  // --- Continuous Sounds ---
  public startContinuousSounds() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    // Carve Noise Setup (White noise filtered)
    if (!this.carveGainNode) {
      const bufferSize = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      this.carveNoiseNode = this.ctx.createBufferSource();
      this.carveNoiseNode.buffer = buffer;
      this.carveNoiseNode.loop = true;

      this.carveFilterNode = this.ctx.createBiquadFilter();
      this.carveFilterNode.type = 'bandpass';
      this.carveFilterNode.frequency.value = 800;
      this.carveFilterNode.Q.value = 1.5;

      this.carveGainNode = this.ctx.createGain();
      this.carveGainNode.gain.value = 0;

      this.carveNoiseNode.connect(this.carveFilterNode);
      this.carveFilterNode.connect(this.carveGainNode);
      this.carveGainNode.connect(this.ctx.destination);

      this.carveNoiseNode.start();
    }

    // Wind Sound
    if (!this.windGainNode) {
      const bufferSize = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const windSource = this.ctx.createBufferSource();
      windSource.buffer = buffer;
      windSource.loop = true;

      this.windFilterNode = this.ctx.createBiquadFilter();
      this.windFilterNode.type = 'lowpass';
      this.windFilterNode.frequency.value = 200;

      this.windGainNode = this.ctx.createGain();
      this.windGainNode.gain.value = 0;

      windSource.connect(this.windFilterNode);
      this.windFilterNode.connect(this.windGainNode);
      this.windGainNode.connect(this.ctx.destination);

      windSource.start();
    }
  }

  public updateCarveAndWind(speedRatio: number, turningAmount: number, isAirborne: boolean) {
    if (this.isMuted || !this.ctx) return;

    const now = this.ctx.currentTime;

    if (this.carveGainNode && this.carveFilterNode) {
      if (isAirborne) {
        this.carveGainNode.gain.setTargetAtTime(0, now, 0.05);
      } else {
        const turnEffect = Math.abs(turningAmount);
        const volume = (0.05 + turnEffect * 0.3) * Math.min(1, speedRatio);
        const freq = 600 + speedRatio * 1400 + turnEffect * 800;
        this.carveGainNode.gain.setTargetAtTime(volume, now, 0.05);
        this.carveFilterNode.frequency.setTargetAtTime(freq, now, 0.05);
      }
    }

    if (this.windGainNode && this.windFilterNode) {
      const windVol = isAirborne ? 0.25 * speedRatio : 0.08 * speedRatio;
      const windFreq = 200 + speedRatio * 1200;
      this.windGainNode.gain.setTargetAtTime(windVol, now, 0.1);
      this.windFilterNode.frequency.setTargetAtTime(windFreq, now, 0.1);
    }
  }

  // --- One-Shot Sound Effects ---

  public playJump() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    const now = this.ctx.currentTime;

    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(450, now + 0.18);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playLanding(quality: 'PERFECT' | 'CLEAN' | 'SKETCHY' | 'WIPEOUT') {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;

    if (quality === 'WIPEOUT') {
      // Crash impact sound
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(30, now + 0.4);

      gain.gain.setValueAtTime(0.5, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.5);
    } else {
      // Clean landing thud + cheer
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.exponentialRampToValueAtTime(50, now + 0.15);

      const vol = quality === 'PERFECT' ? 0.4 : 0.25;
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.18);

      if (quality === 'PERFECT') {
        this.playChime(880, 0.1);
      }
    }
  }

  public playTrickGrab() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(523.25, now); // C5
    osc.frequency.setValueAtTime(659.25, now + 0.08); // E5

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.2);
  }

  public play1080Combo() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C E G C

    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'square';
      osc.frequency.value = freq;

      const startTime = now + idx * 0.07;
      gain.gain.setValueAtTime(0.25, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.25);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + 0.25);
    });

    // Voice announcement using Web Speech API if available
    this.announceVoice('1080 Spin! Incredible!');
  }

  public playUnlock() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51]; // C E G C E

    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.value = freq;

      const startTime = now + idx * 0.08;
      gain.gain.setValueAtTime(0.3, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.3);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + 0.3);
    });

    this.announceVoice('Gear Unlocked!');
  }

  public playChime(freq = 600, duration = 0.15) {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.value = freq;

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  }

  public playRailGrind() {
    if (this.isMuted) return;
    this.initContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.linearRampToValueAtTime(240, now + 0.1);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.12);
  }

  public announceVoice(text: string) {
    if (this.isMuted) return;
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.2;
        utterance.pitch = 1.1;
        utterance.volume = 0.8;
        window.speechSynthesis.speak(utterance);
      } catch {
        // Fallback silently if speech synth disabled
      }
    }
  }

  // --- Dynamic Arcade 90s Music Synth ---
  public startMusic() {
    if (this.isMuted || this.musicPlaying) return;
    this.initContext();
    if (!this.ctx) return;

    this.musicPlaying = true;

    // 135 BPM retro bassline beat
    const bpm = 135;
    const stepTime = (60 / bpm) / 4; // sixteenth notes
    let step = 0;

    const bassline = [
      110, 110, 130.81, 110,  146.83, 110, 130.81, 110,
      98,  98,  110,    98,   130.81, 98,  110,    98
    ]; // A G C D pattern

    const synthLead = [
      440, 0, 523.25, 0, 659.25, 523.25, 440, 0,
      392, 0, 440,    0, 523.25, 440,    392, 0
    ];

    this.musicInterval = window.setInterval(() => {
      if (!this.ctx || !this.musicPlaying || this.isMuted) return;

      const now = this.ctx.currentTime;

      // Bass note
      const bassFreq = bassline[step % bassline.length];
      if (bassFreq > 0) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.value = bassFreq;

        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + stepTime * 1.5);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + stepTime * 1.5);
      }

      // Lead note
      const leadFreq = synthLead[step % synthLead.length];
      if (leadFreq > 0 && step % 2 === 0) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.value = leadFreq * 1.5;

        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + stepTime * 2);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + stepTime * 2);
      }

      step++;
    }, stepTime * 1000);
  }

  public stopMusic() {
    this.musicPlaying = false;
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }
}

export const sound = new SoundEngine();
