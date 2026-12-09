import { deriveScorePlan } from "../engine/affectiveScore.js";

const clamp = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));

export class SelmaAffectiveDirector {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.nodes = {};
    this.enabled = false;
    this.lastRewardAt = 0;
    this.options = { intensity: 0.72, reducedStimulation: false, muted: false };
  }

  async enable() {
    if (this.enabled) return true;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return false;
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.12;
    this.master.connect(this.ctx.destination);

    this.nodes.low = this.makeVoice("sine", 73.42, 0.025);
    this.nodes.warm = this.makeVoice("triangle", 146.83, 0.018);
    this.nodes.choir = this.makeVoice("sine", 220.0, 0.012);
    this.nodes.motif = this.makeVoice("triangle", 293.66, 0.009);

    await this.ctx.resume();
    this.enabled = true;
    return true;
  }

  makeVoice(type, frequency, gainValue) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    osc.type = type;
    osc.frequency.value = frequency;
    filter.type = "lowpass";
    filter.frequency.value = 1200;
    gain.gain.value = gainValue;
    osc.connect(filter).connect(gain).connect(this.master);
    osc.start();
    return { osc, gain, filter };
  }

  setOptions(patch = {}) {
    this.options = { ...this.options, ...patch };
    if (this.master && "muted" in patch) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.linearRampToValueAtTime(patch.muted ? 0 : 0.12, now + 0.25);
    }
  }

  update(affect) {
    if (!this.enabled || !this.ctx) return deriveScorePlan(affect, this.options);
    const plan = deriveScorePlan(affect, this.options);
    const now = this.ctx.currentTime;
    const ramp = 1.4;
    const setGain = (node, v, scale) => {
      node.gain.gain.cancelScheduledValues(now);
      node.gain.gain.linearRampToValueAtTime(clamp(v * scale, 0, 0.08), now + ramp);
    };
    setGain(this.nodes.low, plan.layers.lowStrings, 0.038 * plan.intensity);
    setGain(this.nodes.warm, plan.layers.warmStrings, 0.032 * plan.intensity);
    setGain(this.nodes.choir, plan.layers.choir, 0.026 * plan.intensity);
    setGain(this.nodes.motif, plan.layers.selmaMotif, 0.025 * plan.intensity);

    const brightnessHz = 500 + plan.brightness * 2600;
    for (const node of Object.values(this.nodes)) {
      node.filter.frequency.cancelScheduledValues(now);
      node.filter.frequency.linearRampToValueAtTime(brightnessHz, now + ramp);
    }
    return plan;
  }

  rewardPulse(amount = 0.5) {
    if (!this.enabled || !this.ctx || this.options.muted) return false;
    const nowMs = performance.now();
    if (nowMs - this.lastRewardAt < 1600) return false;
    this.lastRewardAt = nowMs;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(392, now);
    osc.frequency.exponentialRampToValueAtTime(523.25, now + 0.28);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.025 * clamp(amount), now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
    osc.connect(gain).connect(this.master);
    osc.start(now);
    osc.stop(now + 0.52);
    return true;
  }

  stop() {
    if (!this.ctx) return;
    for (const node of Object.values(this.nodes)) {
      try { node.osc.stop(); } catch {}
    }
    this.ctx.close();
    this.ctx = null;
    this.enabled = false;
    this.nodes = {};
  }
}
