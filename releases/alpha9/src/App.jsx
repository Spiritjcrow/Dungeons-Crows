import React, { useEffect, useMemo, useState } from "react";
import guideText from "./data/guide.md?raw";
import { ENTITY_TYPES } from "./data/models.js";
import { ARCHETYPES, ARCHETYPE_NAMES } from "./data/archetypes.js";
import { generateTile, narrateOutcome } from "./engine/dm.js";
import { addUniqueItem, resolveCheck } from "./engine/rules.js";
import { clearSession, loadSession, saveSession } from "./storage.js";
import Warfront from "./components/Warfront.jsx";
import ReactiveRealm from "./components/ReactiveRealm.jsx";
import SVFE3DView from "./components/SVFE3DView.jsx";
import LabyrinthHubs from "./components/LabyrinthHubs.jsx";
import { createLegacyState } from "./engine/legacyMechanics.js";
import { DEFAULT_AFFECT, inferDialogueAffect, applyAffectiveEvent, decayAffect } from "./engine/affectiveScore.js";
import { SelmaAffectiveDirector } from "./audio/selmaAffectiveDirector.js";
import AffectiveAudioPanel from "./components/AffectiveAudioPanel.jsx";

function createSession(name, archetype) {
  const spec = ARCHETYPES[archetype];
  const seed = Date.now() % 100000;
  const firstTile = generateTile({ seed }, 0, 0);
  return {
    id: `campaign-${seed}`,
    title: "The Black Crown",
    player_name: name || "Unnamed Crow",
    player_archetype: archetype,
    player_stats: { ...spec.stats },
    level: 1,
    xp: 0,
    gold: 0,
    stat_points: 0,
    skill_points: 0,
    abilities: [...spec.abilities],
    inventory: [...spec.startingEquipment],
    inventoryItems: [],
    equipment: { weapon: null, head: null, body: null, gloves: null, boots: null, charm: null },
    current_location: "0,0",
    story_log: [{
      role: "system",
      content: `Campaign created for ${name || "Unnamed Crow"} the ${archetype}.`,
      ts: new Date().toISOString()
    }],
    map_tiles: [firstTile],
    turn_count: 0,
    status: "active",
    seed,
    legacyDungeonSystems: createLegacyState(archetype)
  };
}

function StoryLog({ entries }) {
  return <div className="storyLog">
    {entries.slice().reverse().map((e, i) =>
      <div className={`entry ${e.role}`} key={`${e.ts}-${i}`}>
        <b>{e.role.toUpperCase()}</b><span>{e.content}</span>
      </div>
    )}
  </div>;
}

export default function App() {
  const guideRoute = window.location.pathname.replace(/\/+$/, "").toLowerCase() === "/crowsguide";
  if (guideRoute) {
    return <main className="shell">
      <header>
        <div><p className="eyebrow">Reference Manual</p><h1>Crows Guide</h1></div>
        <button className="ghost" onClick={() => { window.location.href = "/"; }}>Back to Game</button>
      </header>
      <pre className="guide">{guideText}</pre>
    </main>;
  }
  const [session, setSession] = useState(() => loadSession());
  const [name, setName] = useState("");
  const [archetype, setArchetype] = useState("Scavenger");
  const [command, setCommand] = useState("Search the chamber");
  const [showGuide, setShowGuide] = useState(false);
  const [listening, setListening] = useState(false);
  const [view, setView] = useState("reactive");
  const [affect, setAffect] = useState({ ...DEFAULT_AFFECT });
  const audioDirector = useMemo(() => new SelmaAffectiveDirector(), []);

  useEffect(() => () => audioDirector.stop(), [audioDirector]);

  function updateAffect(transform, rewardPulse = 0) {
    setAffect(prev => {
      const next = transform(prev);
      audioDirector.update(next);
      if (rewardPulse > 0) audioDirector.rewardPulse(rewardPulse);
      return next;
    });
  }

  const tile = useMemo(() => {
    if (!session) return null;
    const [x, y] = session.current_location.split(",").map(Number);
    return session.map_tiles.find(t => t.x === x && t.y === y) || session.map_tiles[0];
  }, [session]);

  function commit(next) {
    setSession(next);
    saveSession(next);
  }

  function startGame() {
    setAffect({ ...DEFAULT_AFFECT });
    commit(createSession(name, archetype));
  }

  function act(actionText = command) {
    if (!session || !actionText.trim()) return;
    const statMap = {
      Scavenger: "wit",
      Oracle: "wit",
      Skyborn: "flight",
      Bonecaller: "wit",
      Nightwing: "flight"
    };
    const stat = statMap[session.player_archetype];
    const check = resolveCheck({
      sessionId: session.id,
      turn: session.turn_count + 1,
      action: actionText.trim(),
      statValue: session.player_stats[stat],
      difficulty: 10 + tile.intensity
    });
    const next = structuredClone(session);
    next.turn_count += 1;
    next.story_log.push({
      role: "player",
      content: actionText.trim(),
      ts: new Date().toISOString()
    });
    const dmLine = narrateOutcome({
      tile,
      action: actionText.trim(),
      check,
      archetype: session.player_archetype
    });
    next.story_log.push({
      role: "dm",
      content: dmLine,
      ts: new Date().toISOString()
    });

    let affectEvent = check.success ? "exploration" : "danger_warning";
    let rewardPulse = 0;
    if (check.success) {
      next.xp += 5 + tile.intensity;
      if (check.critical) {
        next.inventory = addUniqueItem(next.inventory, "Black Crown Shard");
        next.player_stats.shiny_trinkets += 1;
        affectEvent = "loot_rare";
        rewardPulse = 0.7;
      }
    }

    if (next.xp >= next.level * 25) {
      next.xp = 0;
      next.level += 1;
      next.player_stats.vitality += 1;
      next.story_log.push({
        role: "system",
        content: `Level ${next.level} reached. Vitality increased.`,
        ts: new Date().toISOString()
      });
      affectEvent = "level_up";
      rewardPulse = 0.9;
    }

    commit(next);
    updateAffect(prev => applyAffectiveEvent(inferDialogueAffect(dmLine, decayAffect(prev, 0.04)), affectEvent, 0.9), rewardPulse);
  }

  function move(dx, dy) {
    if (!session) return;
    const [x, y] = session.current_location.split(",").map(Number);
    const nx = x + dx, ny = y + dy;
    const next = structuredClone(session);
    next.current_location = `${nx},${ny}`;
    if (!next.map_tiles.some(t => t.x === nx && t.y === ny)) {
      next.map_tiles.push(generateTile(next, nx, ny));
    }
    next.story_log.push({
      role: "system",
      content: `Moved to ${nx},${ny}.`,
      ts: new Date().toISOString()
    });
    commit(next);
    updateAffect(prev => applyAffectiveEvent(decayAffect(prev, 0.10), "exploration", 0.7));
  }

  function voice() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      alert("Speech recognition is not available in this browser. Text controls remain fully supported.");
      return;
    }
    const rec = new SR();
    rec.lang = "en-US";
    rec.interimResults = false;
    setListening(true);
    rec.onresult = e => {
      const text = e.results[0][0].transcript;
      setCommand(text);
      setListening(false);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  }

  if (!session) {
    return <main className="shell">
      <header>
        <div>
          <p className="eyebrow">Standalone Alpha 5 · Raven Hub Labyrinth</p>
          <h1>Dungeons & Crows</h1>
          <p>No Base44 runtime required.</p>
        </div>
        <button className="ghost" onClick={() => setShowGuide(!showGuide)}>Crows Guide</button>
      </header>

      {showGuide && <pre className="guide">{guideText}</pre>}

      <section className="card">
        <h2>Standalone data architecture</h2>
        <p>{Object.keys(ENTITY_TYPES).join(" · ")}</p>
      </section>

      <section className="card setup">
        <label>Player name<input value={name} onChange={e => setName(e.target.value)} /></label>
        <label>Archetype
          <select value={archetype} onChange={e => setArchetype(e.target.value)}>
            {ARCHETYPE_NAMES.map(a => <option key={a}>{a}</option>)}
          </select>
        </label>
        <div className="archetype">
          <h2>{archetype}</h2>
          <p>{ARCHETYPES[archetype].tagline}</p>
          <p><b>Abilities:</b> {ARCHETYPES[archetype].abilities.join(" · ")}</p>
        </div>
        <button onClick={startGame}>Begin Campaign</button>
      </section>
    </main>;
  }

  const s = session.player_stats;
  return <main className="shell">
    <header>
      <div>
        <p className="eyebrow">{session.title}</p>
        <h1>{session.player_name} · {session.player_archetype}</h1>
        <p>Level {session.level} · Turn {session.turn_count} · XP {session.xp} · Crowns {session.gold || 0}</p>
      </div>
      <div className="headerActions">
        <button className="ghost" onClick={() => setShowGuide(!showGuide)}>Guide</button>
        <button className="danger" onClick={() => { clearSession(); setSession(null); }}>Reset</button>
      </div>
    </header>

    {showGuide && <pre className="guide">{guideText}</pre>}

    <nav className="modeTabs" aria-label="Game mode">
      <button className={view === "reactive" ? "active" : "ghost"} onClick={() => setView("reactive")}>Reactive Realm</button>
      <button className={view === "svfe3d" ? "active" : "ghost"} onClick={() => setView("svfe3d")}>SVFE 3D</button>
      <button className={view === "warfront" ? "active" : "ghost"} onClick={() => setView("warfront")}>Warfront</button>
      <button className={view === "labyrinth" ? "active" : "ghost"} onClick={() => setView("labyrinth")}>Raven Hubs</button>
      <button className={view === "adventure" ? "active" : "ghost"} onClick={() => setView("adventure")}>Dungeon Adventure</button>
      <button className={view === "character" ? "active" : "ghost"} onClick={() => setView("character")}>Character & Loot</button>
    </nav>

    <AffectiveAudioPanel affect={affect} director={audioDirector} />

    {view === "reactive" && <ReactiveRealm session={session} />}

    {view === "svfe3d" && <SVFE3DView session={session} />}

    {view === "warfront" && <Warfront session={session} commit={commit} />}

    {view === "labyrinth" && <LabyrinthHubs session={session} commit={commit} />}

    {view === "adventure" && <section className="grid">
      <article className="card">
        <h2>{tile.biome}</h2>
        <p>{tile.label}</p>
        <p>Danger intensity: {tile.intensity}/5</p>
        <div className="dpad">
          <button onClick={() => move(0,-1)}>↑</button>
          <button onClick={() => move(-1,0)}>←</button>
          <button onClick={() => move(1,0)}>→</button>
          <button onClick={() => move(0,1)}>↓</button>
        </div>
      </article>

      <article className="card">
        <h2>Character</h2>
        <div className="stats">
          <span>Vitality <b>{s.vitality}</b></span>
          <span>Wit <b>{s.wit}</b></span>
          <span>Flight <b>{s.flight}</b></span>
          <span>Feathers <b>{s.feathers}</b></span>
          <span>Shinies <b>{s.shiny_trinkets}</b></span>
        </div>
        <h3>Abilities</h3>
        <p>{session.abilities.join(" · ")}</p>
        <h3>Inventory</h3>
        <p>{session.inventory.join(" · ")}</p>
      </article>
    </section>}

    {view === "character" && <section className="card characterSheet">
      <h2>Character & Equipment</h2>
      <div className="stats">
        <span>Vitality <b>{s.vitality}</b></span>
        <span>Wit <b>{s.wit}</b></span>
        <span>Flight <b>{s.flight}</b></span>
        <span>Feathers <b>{s.feathers}</b></span>
        <span>Stat points <b>{session.stat_points || 0}</b></span>
        <span>Skill points <b>{session.skill_points || 0}</b></span>
      </div>
      <h3>Equipped</h3>
      <div className="equipmentGrid">
        {Object.entries(session.equipment || {}).map(([slot,item]) => <div className="equipmentSlot" key={slot}><b>{slot}</b><span>{item ? `${item.rarityLabel} ${item.name}` : "Empty"}</span></div>)}
      </div>
      <h3>Loot inventory</h3>
      <div className="inventoryList">
        {(session.inventoryItems || []).length ? (session.inventoryItems || []).slice().reverse().map(item => <div className={`inventoryRow rarity-${item.rarity}`} key={item.id}><b>{item.rarityLabel} {item.name}</b><span>{item.slot} · power {item.power} · {item.affixes.join(" · ") || "no affixes"}</span></div>) : <p>No warfront loot yet.</p>}
      </div>
    </section>}

    {view === "adventure" && <section className="card actionBox">
      <h2>Your action</h2>
      <textarea value={command} onChange={e => setCommand(e.target.value)} rows="3" />
      <div className="actionRow">
        <button onClick={() => act()}>Resolve Action</button>
        <button className="ghost" onClick={voice}>{listening ? "Listening…" : "Voice Command"}</button>
      </div>
      <div className="quick">
        {["Search the chamber","Study the omen","Sneak past the threat","Take flight","Inspect the relic"].map(x =>
          <button className="chip" key={x} onClick={() => { setCommand(x); act(x); }}>{x}</button>
        )}
      </div>
    </section>}

    <section className="card">
      <h2>Canonical Event Ledger</h2>
      <StoryLog entries={session.story_log} />
    </section>
  </main>;
}
