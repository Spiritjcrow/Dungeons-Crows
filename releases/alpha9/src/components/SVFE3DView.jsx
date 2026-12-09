import React,{useEffect,useRef,useState} from 'react';
import { buildSVFEScene } from '../render/svfeScene.js';
import { WebGLSVFERenderer } from '../render/webglSvfeRenderer.js';
import { createReactiveBackend } from '../compute/reactiveBackend.js';
import { createReactiveField, depositReaction } from '../engine/reactiveEnvironment.js';
import { FRACTAL_PRESETS, chooseFractalPresetForEvent, createFractalPhaseState, fractalUniforms, triggerFractalPhase, updateFractalPhase } from '../render/fractalPhaseEngine.js';

export default function SVFE3DView({session}){
  const canvasRef=useRef(null),keys=useRef(new Set()),player=useRef({x:0,y:0,z:0});
  const fractalRef=useRef(createFractalPhaseState({
    seed:session.seed,
    reducedMotion:typeof matchMedia==='function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  }));
  const [info,setInfo]=useState({renderer:'initializing',compute:'initializing',x:0,y:0,z:0,phase:'idle',phaseIntensity:0});
  const [phasePreset,setPhasePreset]=useState('ink-cathedral');
  const [clarity,setClarity]=useState(0.74);
  const [maxIntensity,setMaxIntensity]=useState(0.82);
  const settingsRef=useRef({clarity,maxIntensity});
  settingsRef.current={clarity,maxIntensity};

  const triggerPhase=(reason='manual')=>{
    fractalRef.current={...fractalRef.current,...settingsRef.current};
    fractalRef.current=triggerFractalPhase(fractalRef.current,{
      preset:phasePreset,
      reason,
      strength:1
    });
    setInfo(v=>({...v,phase:FRACTAL_PRESETS[fractalRef.current.preset]?.label||fractalRef.current.preset}));
  };
  useEffect(()=>{let renderer,raf=0,last=performance.now(),backend,alive=true,field=createReactiveField({width:256,height:256,cellSize:8,seed:session.seed});
    try{renderer=new WebGLSVFERenderer(canvasRef.current);setInfo(v=>({...v,renderer:'WebGL2 SVFE adapter'}));}catch(e){setInfo(v=>({...v,renderer:`unavailable: ${e.message}`}));return;}
    createReactiveBackend(globalThis).then(b=>{if(!alive){b.dispose();return;}backend=b;setInfo(v=>({...v,compute:b.mode}));});
    const down=e=>{const k=e.key.toLowerCase();if(['w','a','s','d','q','e','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();keys.current.add(k);}};const up=e=>keys.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);
    let computeClock=0,busy=false;
    const loop=now=>{const dt=Math.min(.05,(now-last)/1000);last=now;fractalRef.current={...fractalRef.current,...settingsRef.current};fractalRef.current=updateFractalPhase(fractalRef.current,dt);const k=keys.current,p=player.current;let dx=0,dz=0,dy=0;if(k.has('w')||k.has('arrowup'))dz-=1;if(k.has('s')||k.has('arrowdown'))dz+=1;if(k.has('a')||k.has('arrowleft'))dx-=1;if(k.has('d')||k.has('arrowright'))dx+=1;if(k.has('e'))dy+=1;if(k.has('q'))dy-=1;const l=Math.hypot(dx,dz)||1;p.x=Math.max(-44,Math.min(44,p.x+dx/l*12*dt));p.z=Math.max(-44,Math.min(44,p.z+dz/l*12*dt));p.y=Math.max(0,Math.min(30,p.y+dy*8*dt));
      if((dx||dz)&&p.y<1)field=depositReaction(field,{x:128+p.x*2,y:128+p.z*2,ink:.08,impulse:.02,radius:1});
      computeClock+=dt;if(backend&&!busy&&computeClock>.08){const stepDt=computeClock;computeClock=0;busy=true;const snapshot=field;backend.step(snapshot,stepDt).then(next=>{if(alive)field=next;}).catch(()=>{}).finally(()=>busy=false);}
      const scene=buildSVFEScene({seed:session.seed,player:p,count:84});
      const cam={x:p.x,y:p.y+18,z:p.z+28,yaw:0,pitch:-.48};
      const fUniforms=fractalUniforms(fractalRef.current,now/1000);
      renderer.render(scene,cam,{fractal:fUniforms,timeSeconds:now/1000});
      if(Math.floor(now/180)!==Math.floor((now-dt*1000)/180))setInfo(v=>({...v,x:p.x,y:p.y,z:p.z,phaseIntensity:fUniforms.intensity,phase:fractalRef.current.active?(FRACTAL_PRESETS[fractalRef.current.preset]?.label||fractalRef.current.preset):'idle'}));
      raf=requestAnimationFrame(loop);
    };
    raf=requestAnimationFrame(loop);return()=>{alive=false;cancelAnimationFrame(raf);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);backend?.dispose();renderer?.dispose();};
  },[session.seed]);
  return <section className="card fractalRealm">
    <div className="realmHeader">
      <div>
        <p className="eyebrow">SVFE Sovereign 3D Preview · Fractal Phase Engine</p>
        <h2>WebGL 3D + InkMesh + Kaleidoscopic Phase Shift</h2>
        <p>WASD / arrows move · Q/E descend/ascend. The fractal pass is visual-only: collision, combat targeting and world authority remain stable underneath it.</p>
      </div>
      <button className="skillButton" onClick={()=>triggerPhase('manual-phase-shift')}>Phase Shift</button>
    </div>

    <div className="fractalControls">
      <label>Fractal mode
        <select value={phasePreset} onChange={e=>setPhasePreset(e.target.value)}>
          {Object.entries(FRACTAL_PRESETS).map(([id,p])=><option key={id} value={id}>{p.label}</option>)}
        </select>
      </label>
      <label>Maximum surreal intensity
        <input type="range" min="0" max="0.95" step="0.01" value={maxIntensity} onChange={e=>setMaxIntensity(Number(e.target.value))}/>
        <small>{Math.round(maxIntensity*100)}%</small>
      </label>
      <label>Scene clarity anchor
        <input type="range" min="0.35" max="1" step="0.01" value={clarity} onChange={e=>setClarity(Number(e.target.value))}/>
        <small>{Math.round(clarity*100)}%</small>
      </label>
    </div>

    <canvas ref={canvasRef} style={{width:'100%',aspectRatio:'16/9',display:'block',borderRadius:12,background:'#08090a'}}/>
    <div className="telemetryStrip">
      <span>Renderer <b>{info.renderer}</b></span>
      <span>InkMesh <b>{info.compute}</b></span>
      <span>Fractal <b>{info.phase}</b></span>
      <span>Shift <b>{Math.round(info.phaseIntensity*100)}%</b></span>
      <span>X <b>{info.x.toFixed(1)}</b></span>
      <span>Y <b>{info.y.toFixed(1)}</b></span>
      <span>Z <b>{info.z.toFixed(1)}</b></span>
    </div>
  </section>;
}
