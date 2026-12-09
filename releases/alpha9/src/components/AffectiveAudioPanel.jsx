import React, { useMemo, useState } from "react";
import { deriveScorePlan } from "../engine/affectiveScore.js";

export default function AffectiveAudioPanel({ affect, director, onOptions }) {
  const [enabled, setEnabled] = useState(false);
  const [muted, setMuted] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [intensity, setIntensity] = useState(72);
  const plan = useMemo(() => deriveScorePlan(affect, { intensity: intensity / 100, reducedStimulation: reduced }), [affect, intensity, reduced]);

  async function toggleEnabled() {
    if (!enabled) {
      const ok = await director.enable();
      if (!ok) return;
      director.setOptions({ muted, reducedStimulation: reduced, intensity: intensity / 100 });
      director.update(affect);
      setEnabled(true);
    } else {
      director.stop();
      setEnabled(false);
    }
  }

  function apply(next) {
    director.setOptions(next);
    director.update(affect);
    onOptions?.(next);
  }

  return <section className="card affectiveAudioPanel">
    <h2>Selma Affective Score</h2>
    <p className="smallText">Dialogue and game events shape the score's tension, warmth, wonder, reward accent, and Selma motif. This system supports mood and immersion; it does not claim to alter specific brain chemicals.</p>
    <div className="actionRow">
      <button onClick={toggleEnabled}>{enabled ? "Disable Adaptive Audio" : "Enable Adaptive Audio"}</button>
      <button className="ghost" onClick={() => { const next = !muted; setMuted(next); apply({ muted: next }); }}>{muted ? "Unmute" : "Mute"}</button>
      <button className="ghost" onClick={() => { const next = !reduced; setReduced(next); apply({ reducedStimulation: next }); }}>{reduced ? "Reduced Stimulation: ON" : "Reduced Stimulation"}</button>
    </div>
    <label>Adaptive intensity {intensity}%
      <input type="range" min="0" max="100" value={intensity} onChange={e => { const next = Number(e.target.value); setIntensity(next); apply({ intensity: next / 100 }); }} />
    </label>
    <div className="stats">
      <span>Tempo <b>{plan.bpm} BPM</b></span>
      <span>Score intensity <b>{Math.round(plan.intensity * 100)}%</b></span>
      <span>Selma motif <b>{Math.round(plan.layers.selmaMotif * 100)}%</b></span>
      <span>War drums <b>{Math.round(plan.layers.warDrums * 100)}%</b></span>
      <span>Wonder <b>{Math.round((affect.wonder || 0) * 100)}%</b></span>
      <span>Tension <b>{Math.round((affect.tension || 0) * 100)}%</b></span>
    </div>
  </section>;
}
