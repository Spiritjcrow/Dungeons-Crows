import { migrateSessionState, type Combatant, type GameSession } from './game';

export type StoreCategory =
  | 'armor'
  | 'cloak'
  | 'wings'
  | 'emote'
  | 'weapon'
  | 'companion'
  | 'banner'
  | 'mount';

export type StoreAcquisition =
  | 'starter'
  | 'cawforge'
  | 'premium-preview';

export type StoreItem = {
  id: string;
  season: 1;
  name: string;
  category: StoreCategory;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  acquisition: StoreAcquisition;
  cawforgePrice: number | null;
  gameplayStatImpact: false;
  description: string;
};

export const season1Catalog: StoreItem[] = [
  {
    id: 'starter-iron-feathers',
    season: 1,
    name: 'Iron Feathers',
    category: 'armor',
    rarity: 'common',
    acquisition: 'starter',
    cawforgePrice: 0,
    gameplayStatImpact: false,
    description: 'Starter black-steel field armor. Cosmetic identity only.',
  },
  {
    id: 'ashen-talons-armor',
    season: 1,
    name: 'Ashen Talons',
    category: 'armor',
    rarity: 'rare',
    acquisition: 'cawforge',
    cawforgePrice: 150,
    gameplayStatImpact: false,
    description: 'Charred plate and feathered pauldrons forged for Ravenwatch veterans.',
  },
  {
    id: 'moonfeather-cloak',
    season: 1,
    name: 'Moonfeather Cloak',
    category: 'cloak',
    rarity: 'rare',
    acquisition: 'cawforge',
    cawforgePrice: 100,
    gameplayStatImpact: false,
    description: 'A pale-black cloak with moonlit feather embroidery.',
  },
  {
    id: 'ember-wing-skin',
    season: 1,
    name: 'Ember Wing Skin',
    category: 'wings',
    rarity: 'epic',
    acquisition: 'cawforge',
    cawforgePrice: 125,
    gameplayStatImpact: false,
    description: 'Cosmetic ember-lit feathers for already-unlocked flight wings.',
  },
  {
    id: 'nightwind-wing-skin',
    season: 1,
    name: 'Nightwind Wing Skin',
    category: 'wings',
    rarity: 'legendary',
    acquisition: 'cawforge',
    cawforgePrice: 250,
    gameplayStatImpact: false,
    description: 'Long black-violet flight feathers with a spectral edge.',
  },
  {
    id: 'warden-blade-skin',
    season: 1,
    name: 'Warden Blade Appearance',
    category: 'weapon',
    rarity: 'rare',
    acquisition: 'cawforge',
    cawforgePrice: 75,
    gameplayStatImpact: false,
    description: 'A rust-black visual treatment for equipped melee weapons.',
  },
  {
    id: 'gravebell-emote',
    season: 1,
    name: 'Gravebell Emote',
    category: 'emote',
    rarity: 'common',
    acquisition: 'cawforge',
    cawforgePrice: 25,
    gameplayStatImpact: false,
    description: 'Ring a spectral gravebell and summon a brief crow chorus.',
  },
  {
    id: 'rook-sigil-banner',
    season: 1,
    name: 'Broken Rook Banner',
    category: 'banner',
    rarity: 'rare',
    acquisition: 'cawforge',
    cawforgePrice: 50,
    gameplayStatImpact: false,
    description: 'A party banner bearing a cracked rook sigil.',
  },
  {
    id: 'crowling-companion',
    season: 1,
    name: 'Crowling Companion',
    category: 'companion',
    rarity: 'epic',
    acquisition: 'cawforge',
    cawforgePrice: 200,
    gameplayStatImpact: false,
    description: 'A cosmetic young crow companion that follows the player.',
  },
  {
    id: 'founder-obsidian-regalia',
    season: 1,
    name: 'Founder Obsidian Regalia',
    category: 'armor',
    rarity: 'legendary',
    acquisition: 'premium-preview',
    cawforgePrice: null,
    gameplayStatImpact: false,
    description: 'Preview-only founder cosmetic. Real-money checkout is intentionally disabled.',
  },
  {
    id: 'stormglass-wings',
    season: 1,
    name: 'Stormglass Wings',
    category: 'wings',
    rarity: 'legendary',
    acquisition: 'premium-preview',
    cawforgePrice: null,
    gameplayStatImpact: false,
    description: 'Preview-only wing cosmetic. Does not grant flight permission or stats.',
  },
];

export function storeCatalog() {
  return season1Catalog.map(item => ({ ...item }));
}

function findPlayer(session: GameSession, actorId: string): Combatant {
  const player = session.party.find(member => member.id === actorId);
  if (!player) throw new Error('That adventurer is not part of this Hunt.');
  return player;
}

function findItem(itemId: string): StoreItem {
  const item = season1Catalog.find(entry => entry.id === itemId);
  if (!item) throw new Error('Unknown Season 1 store item.');
  return item;
}

export function purchaseStoreItem(
  sessionInput: GameSession,
  actorId: string,
  itemId: string
): { session: GameSession; item: StoreItem; message: string } {
  const session = migrateSessionState(sessionInput);
  const next = structuredClone(session);
  const player = findPlayer(next, actorId);
  const item = findItem(itemId);

  if (player.ownedItemIds.includes(item.id)) {
    throw new Error('That item is already owned.');
  }

  if (item.acquisition === 'premium-preview') {
    throw new Error(
      'This item is preview-only. Real-money monetization is not enabled.'
    );
  }

  if (item.acquisition === 'starter') {
    throw new Error('Starter items are granted automatically.');
  }

  const price = item.cawforgePrice ?? 0;
  if (player.cawforgeCoins < price) {
    throw new Error(
      `Not enough Cawforge Coin. Required ${price}; available ${player.cawforgeCoins}.`
    );
  }

  player.cawforgeCoins -= price;
  player.ownedItemIds.push(item.id);

  next.log.push({
    turn: next.turnNumber,
    kind: 'system',
    text: `${player.name} acquired ${item.name} for ${price} Cawforge Coin.`,
  });
  next.log = next.log.slice(-40);

  return {
    session: next,
    item,
    message: `${item.name} acquired.`,
  };
}

export function equipStoreItem(
  sessionInput: GameSession,
  actorId: string,
  itemId: string
): { session: GameSession; item: StoreItem; message: string } {
  const session = migrateSessionState(sessionInput);
  const next = structuredClone(session);
  const player = findPlayer(next, actorId);
  const item = findItem(itemId);

  if (item.acquisition === 'premium-preview') {
    throw new Error('Preview-only items cannot be equipped.');
  }

  if (!player.ownedItemIds.includes(item.id)) {
    throw new Error('Own this item before equipping it.');
  }

  if (item.category === 'wings' && !player.wingsUnlocked) {
    throw new Error('Earn functional wings before equipping a wing cosmetic.');
  }

  const sameCategoryIds = new Set(
    season1Catalog
      .filter(entry => entry.category === item.category)
      .map(entry => entry.id)
  );

  player.equippedItemIds = player.equippedItemIds.filter(
    equippedId => !sameCategoryIds.has(equippedId)
  );
  player.equippedItemIds.push(item.id);

  next.log.push({
    turn: next.turnNumber,
    kind: 'system',
    text: `${player.name} equipped ${item.name}.`,
  });
  next.log = next.log.slice(-40);

  return {
    session: next,
    item,
    message: `${item.name} equipped.`,
  };
}
