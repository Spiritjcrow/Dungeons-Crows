export const SOUNDTRACK_MANIFEST = {
  schema: "dc-soundtrack/1.1",
  version: "alpha8",
  cues: [
    { id: "cue.main_title", name: "Main Title Candidate", role: "title", status: "generated-candidate", key: "E minor", bpm: 86 },
    { id: "cue.selma_theme", name: "Selma Theme Candidate", role: "selma", status: "generated-candidate", key: "B minor", bpm: 77 },
    { id: "cue.bell_black_rook", name: "Bell Beneath Black Rook Candidate", role: "dungeon", status: "generated-candidate", key: "A minor", bpm: 98 }
  ],
  adaptiveDimensions: ["valence","arousal","tension","trust","wonder","sorrow","reward","dominance"],
  note: "Candidates were generated through the connected music generator; MP3 bytes are not embedded in Alpha8 yet. The runtime uses the procedural affective Web Audio fallback until approved score files are imported.",
  gameplayBindings: {
    combat_start: ["tension","arousal","warDrums"], boss_phase: ["tension","arousal","bellResonance"], loot_rare: ["reward","wonder","rewardStinger"], level_up: ["reward","valence","selmaMotif"], discovery: ["wonder","ravenFlute"], rest: ["trust","warmStrings"]
  }
};
