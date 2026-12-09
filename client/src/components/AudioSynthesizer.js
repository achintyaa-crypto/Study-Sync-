/**
 * Web Audio API Ambient Sound Synthesizer & Timer Chimes
 * Zero external audio files required!
 */
class AmbientAudioEngine {
  constructor() {
    this.ctx = null;
    this.currentSource = null;
    this.currentGain = null;
    this.isPlaying = false;
    this.currentMode = 'none';
  }

  init() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContext();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playChime() {
    this.init();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now); // D5
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.3); // A5
    osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.6); // D6

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 1.8);
  }

  startAmbient(type = 'rain') {
    this.stopAmbient();
    this.init();

    const bufferSize = 2 * this.ctx.sampleRate;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const whiteNoise = this.ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    const gainNode = this.ctx.createGain();

    if (type === 'rain') {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(800, this.ctx.currentTime);
      gainNode.gain.setValueAtTime(0.12, this.ctx.currentTime);
    } else if (type === 'whitenoise') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1200, this.ctx.currentTime);
      gainNode.gain.setValueAtTime(0.08, this.ctx.currentTime);
    } else if (type === 'lofi') {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(450, this.ctx.currentTime);
      gainNode.gain.setValueAtTime(0.15, this.ctx.currentTime);
    } else if (type === 'cafe') {
      filter.type = 'peaking';
      filter.frequency.setValueAtTime(600, this.ctx.currentTime);
      gainNode.gain.setValueAtTime(0.1, this.ctx.currentTime);
    }

    whiteNoise.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.ctx.destination);

    whiteNoise.start(0);

    this.currentSource = whiteNoise;
    this.currentGain = gainNode;
    this.isPlaying = true;
    this.currentMode = type;
  }

  stopAmbient() {
    if (this.currentSource) {
      try {
        this.currentSource.stop();
        this.currentSource.disconnect();
      } catch (e) {}
      this.currentSource = null;
    }
    this.isPlaying = false;
    this.currentMode = 'none';
  }
}

export const soundEngine = new AmbientAudioEngine();
