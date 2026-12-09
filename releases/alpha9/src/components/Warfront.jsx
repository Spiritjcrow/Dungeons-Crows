import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createWarfront, hitEnemy, levelXpRequired, playerCombatStats, rewardsForKill } from '../engine/combat.js';
import { getUnlockedSkills } from '../data/skills.js';

const W = 900, H = 480;

function nearestAlive(enemies, player, radius = 85) {
  let best = null, dBest = Infinity;
  for (const e of enemies) {
    if (!e.alive) continue;
    const d = Math.hypot(e.x - player.x, e.y - player.y);
    if (d < dBest && d <= radius) { best = e; dBest = d; }
  }
  return best;
}

export default function Warfront({ session, commit }) {
  const canvasRef = useRef(null);
  const [battle, setBattle] = useState(() => createWarfront(session, 96));
  const [player, setPlayer] = useState({ x: 445, y: 365, hp: playerCombatStats(session).maxHp });
  const [message, setMessage] = useState('The warfront opens. Break the enemy formation and hunt its officers.');
  const [skillReady, setSkillReady] = useState({});
  const keys = useRef(new Set());
  const attackCounter = useRef(0);
  const stats = useMemo(() => playerCombatStats(session), [session]);
  const skills = useMemo(() => getUnlockedSkills(session.player_archetype, session.level), [session.player_archetype, session.level]);
  const aliveCount = battle.enemies.filter(e => e.alive).length;

  function applyRewards(killedEnemies, baseKillIndex) {
    if (!killedEnemies.length) return [];
    const next = structuredClone(session);
    const rewards = killedEnemies.map((enemy, i) => rewardsForKill(session, enemy, battle.seed, baseKillIndex + i));
    next.xp = (next.xp || 0) + rewards.reduce((sum, reward) => sum + reward.xp, 0);
    next.gold = (next.gold || 0) + killedEnemies.reduce((sum, enemy) => sum + (enemy.rank === 'officer' ? 30 : enemy.rank === 'elite' ? 12 : 2), 0);
    if (!next.inventoryItems) next.inventoryItems = [];
    for (const reward of rewards) {
      if (reward.loot) {
        next.inventoryItems.push(reward.loot);
        next.story_log.push({ role:'system', content:`Loot: ${reward.loot.rarityLabel} ${reward.loot.name}.`, ts:new Date().toISOString() });
      }
    }
    let req = levelXpRequired(next.level);
    while (next.xp >= req) {
      next.xp -= req;
      next.level += 1;
      next.stat_points = (next.stat_points || 0) + 5;
      next.skill_points = (next.skill_points || 0) + 1;
      next.player_stats.vitality += 1;
      next.story_log.push({ role:'system', content:`Level ${next.level} reached: +5 stat points, +1 skill point.`, ts:new Date().toISOString() });
      req = levelXpRequired(next.level);
    }
    commit(next);
    return rewards;
  }

  function strike(multiplier = 1, radius = 78, label = 'Attack') {
    const candidates = battle.enemies.filter(e => e.alive && Math.hypot(e.x-player.x, e.y-player.y) <= radius);
    if (!candidates.length) { setMessage(`${label}: no enemy in range.`); return; }
    const maxTargets = multiplier >= 2.2 ? 12 : multiplier >= 1.5 ? 6 : 1;
    const ordered = candidates.sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y)).slice(0,maxTargets);
    const nextBattle = structuredClone(battle);
    let killed=0, total=0, crits=0;
    const killedEnemies=[];
    for (const target of ordered) {
      const e = nextBattle.enemies.find(x=>x.id===target.id);
      const result = hitEnemy({ session, enemy:e, skillMultiplier:multiplier, attackIndex:attackCounter.current++ });
      e.hp = Math.max(0, e.hp - result.damage);
      total += result.damage; if (result.crit) crits++;
      if (e.hp === 0 && e.alive) {
        e.alive=false; killed++; nextBattle.kills++;
        if (e.rank==='officer') nextBattle.officerKills++;
        killedEnemies.push(e);
      }
    }
    const rewards = applyRewards(killedEnemies, battle.kills + 1);
    for (const reward of rewards) if (reward.loot) nextBattle.loot.push(reward.loot);
    const bestLoot = rewards.map(r=>r.loot).filter(Boolean).at(-1) || null;
    setBattle(nextBattle);
    setMessage(`${label}: ${total} damage${crits ? ` · ${crits} critical` : ''}${killed ? ` · ${killed} slain` : ''}${bestLoot ? ` · ${bestLoot.rarityLabel} loot!` : ''}`);
  }

  function useSkill(skill, index) {
    const now = Date.now();
    if ((skillReady[skill.id] || 0) > now) return;
    const tierMult = skill.tier===3 ? 3.2 : skill.tier===2 ? 2.25 : 1.65;
    const radius = skill.id.includes('lance') || skill.id.includes('dash') ? 150 : skill.tier===3 ? 145 : 105;
    strike(tierMult, radius, skill.name);
    setSkillReady(r=>({...r,[skill.id]: now + skill.cooldown*1000}));
    setTimeout(()=>setSkillReady(r=>({...r})), skill.cooldown*1000+50);
  }

  function equip(item) {
    const next=structuredClone(session);
    next.equipment ||= {};
    next.equipment[item.slot]=item;
    commit(next);
    setMessage(`Equipped ${item.rarityLabel} ${item.name}.`);
  }

  useEffect(() => {
    const onDown = e => {
      const k=e.key.toLowerCase();
      if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)) { e.preventDefault(); keys.current.add(k); }
      if(k===' '){ e.preventDefault(); strike(); }
    };
    const onUp=e=>keys.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown',onDown); window.addEventListener('keyup',onUp);
    return()=>{window.removeEventListener('keydown',onDown);window.removeEventListener('keyup',onUp);};
  });

  useEffect(() => {
    let raf=0, last=performance.now();
    const loop=(now)=>{
      const dt=Math.min(2.5,(now-last)/16.67); last=now;
      setPlayer(p=>{
        let dx=0,dy=0; const k=keys.current;
        if(k.has('w')||k.has('arrowup'))dy--; if(k.has('s')||k.has('arrowdown'))dy++;
        if(k.has('a')||k.has('arrowleft'))dx--; if(k.has('d')||k.has('arrowright'))dx++;
        const l=Math.hypot(dx,dy)||1;
        return {...p,x:Math.max(35,Math.min(W-35,p.x+dx/l*stats.moveSpeed*dt)),y:Math.max(70,Math.min(H-30,p.y+dy/l*stats.moveSpeed*dt))};
      });
      setBattle(b=>{
        const n=structuredClone(b); let changed=false;
        for(const e of n.enemies){
          if(!e.alive)continue;
          const d=Math.hypot(player.x-e.x,player.y-e.y);
          if(d<230){ const s=e.rank==='officer'?0.42:e.rank==='elite'?0.5:0.6; e.x+=(player.x-e.x)/(d||1)*s*dt; e.y+=(player.y-e.y)/(d||1)*s*dt; changed=true; }
        }
        return changed?n:b;
      });
      raf=requestAnimationFrame(loop);
    };
    raf=requestAnimationFrame(loop); return()=>cancelAnimationFrame(raf);
  },[stats.moveSpeed, player.x, player.y]);

  useEffect(()=>{
    const c=canvasRef.current; if(!c)return; const ctx=c.getContext('2d');
    ctx.clearRect(0,0,W,H);
    const grd=ctx.createLinearGradient(0,0,0,H); grd.addColorStop(0,'#2a241d'); grd.addColorStop(1,'#171411'); ctx.fillStyle=grd;ctx.fillRect(0,0,W,H);
    // Medieval battlefield lanes, palisades, keeps.
    ctx.strokeStyle='rgba(190,170,135,.14)';ctx.lineWidth=1;
    for(let y=88;y<H;y+=44){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
    for(let x=75;x<W;x+=75){ctx.beginPath();ctx.moveTo(x,55);ctx.lineTo(x,H);ctx.stroke();}
    ctx.fillStyle='#3a332a';ctx.fillRect(28,44,160,44);ctx.fillRect(W-205,44,175,44);
    ctx.fillStyle='#544839'; for(let x=38;x<178;x+=24)ctx.fillRect(x,25,14,45); for(let x=W-195;x<W-42;x+=24)ctx.fillRect(x,25,14,45);
    ctx.fillStyle='#251c18';ctx.fillRect(340,118,220,34);ctx.fillStyle='#57432f'; for(let x=350;x<550;x+=25)ctx.fillRect(x,105,12,48);
    // formations / enemies
    for(const e of battle.enemies){
      if(!e.alive)continue; const officer=e.rank==='officer',elite=e.rank==='elite';
      ctx.save();ctx.translate(e.x,e.y);
      ctx.fillStyle=officer?'#a95b4d':elite?'#8d6744':'#6a6254';
      ctx.beginPath();ctx.arc(0,0,officer?8:elite?6:4,0,Math.PI*2);ctx.fill();
      if(officer||elite){ctx.strokeStyle=officer?'#e3b18a':'#cba36e';ctx.lineWidth=2;ctx.stroke();}
      if(officer){ctx.strokeStyle='#b9a37d';ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(0,-18);ctx.lineTo(11,-14);ctx.stroke();}
      if(e.hp<e.maxHp){ctx.fillStyle='#251e1a';ctx.fillRect(-10,-14,20,2);ctx.fillStyle='#b3534b';ctx.fillRect(-10,-14,20*(e.hp/e.maxHp),2);}
      ctx.restore();
    }
    // player crow-knight
    ctx.save();ctx.translate(player.x,player.y);ctx.fillStyle='#ded6c5';ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(8,8);ctx.lineTo(0,4);ctx.lineTo(-8,8);ctx.closePath();ctx.fill();ctx.strokeStyle='#9e8d72';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-4,-1);ctx.lineTo(-16,7);ctx.moveTo(4,-1);ctx.lineTo(16,7);ctx.stroke();ctx.restore();
    const target=nearestAlive(battle.enemies,player,90); if(target){ctx.strokeStyle='rgba(232,211,167,.55)';ctx.beginPath();ctx.arc(target.x,target.y,14,0,Math.PI*2);ctx.stroke();}
  },[battle,player]);

  useEffect(()=>{
    const near=battle.enemies.filter(e=>e.alive&&Math.hypot(e.x-player.x,e.y-player.y)<20);
    if(!near.length)return;
    const incoming=near.reduce((s,e)=>s+e.damage,0)*.018;
    setPlayer(p=>({...p,hp:Math.max(0,p.hp-incoming)}));
  },[battle,player.x,player.y]);

  const hpPct=Math.max(0,Math.min(100,player.hp/stats.maxHp*100));
  return <section className="warfront card">
    <div className="warfrontHeader">
      <div><p className="eyebrow">Warfront Mode · medieval horde battlefield</p><h2>The Siege of Rookwall</h2></div>
      <div className="battleCounters"><span>Enemies <b>{aliveCount}</b></span><span>Kills <b>{battle.kills}</b></span><span>Officers <b>{battle.officerKills}</b></span></div>
    </div>
    <div className="healthbar"><div style={{width:`${hpPct}%`}} /></div>
    <div className="battleReadout">HP {Math.round(player.hp)}/{Math.round(stats.maxHp)} · Damage {Math.round(stats.damage)} · Armor {Math.round(stats.armor)} · XP {session.xp}/{levelXpRequired(session.level)} · Crowns {session.gold||0}</div>
    <canvas ref={canvasRef} width={W} height={H} className="battleCanvas" />
    <div className="battleActions">
      <button onClick={()=>strike()}>Primary Attack</button>
      {skills.slice(0,4).map((s,i)=>{
        const remain=Math.max(0,Math.ceil(((skillReady[s.id]||0)-Date.now())/1000));
        return <button key={s.id} className="skillButton" disabled={remain>0} onClick={()=>useSkill(s,i)}>{s.name}{remain?` ${remain}s`:''}</button>;
      })}
    </div>
    <div className="battleHelp">Move with WASD/arrow keys · Space = primary attack · Skills are wide-area horde attacks · officers and elites have increased health, armor, damage, XP and loot chance.</div>
    <div className="battleMessage" aria-live="polite">{message}</div>
    {!!battle.loot.length && <div className="lootTray"><h3>Warfront loot</h3>{battle.loot.slice(-8).reverse().map(item=><button className={`lootItem rarity-${item.rarity}`} key={item.id} onClick={()=>equip(item)}><b>{item.rarityLabel} {item.name}</b><span>{item.slot} · power {item.power}</span><small>{item.affixes.join(' · ')||'No affixes'}</small></button>)}</div>}
  </section>;
}
