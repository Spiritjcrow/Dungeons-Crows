export type ActionType =
  | 'attack'
  | 'defend'
  | 'interact'
  | 'invoke'
  | 'speak';

export type CampaignStatus =
  | 'active'
  | 'victory'
  | 'defeat';

export type FlightPermit =
  | 'grounded'
  | 'licensed';

export type Combatant = {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  essence: number;
  maxEssence: number;
  cawforgeCoins: number;
  ownedItemIds: string[];
  equippedItemIds: string[];
  wingsUnlocked: boolean;
  flightPermit: FlightPermit;
  flightReputation: number;
  isFlying: boolean;
  currentFlightZoneId: string;
  airspaceViolations: number;
  defense: number;
  isEnemy: boolean;
  defendingUntilTurn?: number;
};

export type LogEntry = {
  turn: number;
  kind: 'system' | 'action' | 'dm';
  text: string;
};

export type GameSession = {
  code: string;
  turnNumber: number;
  activeActorId: string;
  party: Combatant[];
  enemy: Combatant;
  chapter: number;
  campaignStatus: CampaignStatus;
  altarOpened: boolean;
  rookeryPurified: boolean;
  crownBroken: boolean;
  relics: string[];
  ritualAttempts: number;
  score: number;
  seed: number;
  lastNarration: string;
  log: LogEntry[];
};

export type StoreCategory =
  | 'armor'
  | 'cloak'
  | 'wings'
  | 'emote'
  | 'weapon'
  | 'companion'
  | 'banner'
  | 'mount';

export type StoreItem = {
  id: string;
  season: 1;
  name: string;
  category: StoreCategory;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  acquisition: 'starter' | 'cawforge' | 'premium-preview';
  cawforgePrice: number | null;
  gameplayStatImpact: false;
  description: string;
};

export type FlightZone = {
  id: string;
  name: string;
  restricted: boolean;
  minimumReputation: number;
  description: string;
};

export function chapterTitle(chapter: number): string {
  if (chapter === 2) return 'The Bone Rookery';
  if (chapter === 3) return 'The Black Rook';
  return 'The Crow Crypt';
}

export function objectiveFor(session: GameSession) {
  if (session.chapter === 2)
    return {
      id: 'rookery',
      label: 'Cleanse Rookery',
      complete: session.rookeryPurified,
    };

  if (session.chapter === 3)
    return {
      id: 'crown',
      label: 'Break Crown',
      complete: session.crownBroken,
    };

  return {
    id: 'altar',
    label: 'Awaken Altar',
    complete: session.altarOpened,
  };
}
