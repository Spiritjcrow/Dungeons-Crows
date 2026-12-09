const BIOMES = [
  "Ruined Bell Tower",
  "Moonlit Ossuary",
  "Bramble Court",
  "Shattered Aviary",
  "Flooded Archive",
  "Ironroot Warren",
  "Glass Chapel"
];

const ENCOUNTERS = [
  "A lantern-eyed rat knight blocks the passage.",
  "A locked reliquary hums behind a wall of black vines.",
  "A murder of pale crows circles a broken crown.",
  "A merchant spirit offers a map in exchange for a memory.",
  "A cracked statue whispers the name of someone you have never met.",
  "An abandoned feast is still warm."
];

export function generateTile(session, x, y) {
  const i = Math.abs((x * 31 + y * 17 + session.seed) % BIOMES.length);
  const e = Math.abs((x * 13 + y * 29 + session.seed) % ENCOUNTERS.length);
  return {
    x, y,
    biome: BIOMES[i],
    label: ENCOUNTERS[e],
    discovered: true,
    intensity: 1 + Math.abs((x + y + session.seed) % 5)
  };
}

export function narrateOutcome({ tile, action, check, archetype }) {
  const tone = check.success ? "The dungeon yields" : "The dungeon resists";
  const special = check.critical
    ? " A perfect opening appears."
    : check.fumble
      ? " Fate twists sharply against you."
      : "";
  return `${tone}. ${archetype} attempts "${action}" in ${tile.biome}. ` +
    `Roll ${check.roll}${check.mod >= 0 ? "+" : ""}${check.mod} = ${check.total} vs ${check.difficulty}. ` +
    `${check.success ? "Success." : "Failure."}${special}`;
}
