import {
  migrateSessionState,
  type Combatant,
  type GameSession,
} from './game';

export type FlightZone = {
  id: string;
  name: string;
  restricted: boolean;
  minimumReputation: number;
  description: string;
};

export const flightZones: FlightZone[] = [
  {
    id: 'crypt-approach',
    name: 'Crow Crypt Approach',
    restricted: false,
    minimumReputation: 0,
    description: 'Low unrestricted airspace above the outer crypt road.',
  },
  {
    id: 'rookery-skies',
    name: 'Bone Rookery Skies',
    restricted: false,
    minimumReputation: 25,
    description: 'Open airspace above the rookery once functional wings are earned.',
  },
  {
    id: 'ravenwatch-inner-airspace',
    name: 'Ravenwatch Inner Airspace',
    restricted: true,
    minimumReputation: 40,
    description: 'Guarded city airspace. Unlawful entry authorizes interception.',
  },
  {
    id: 'black-rook-crown-airspace',
    name: 'Black Rook Crown Airspace',
    restricted: true,
    minimumReputation: 60,
    description: 'High-risk sovereign airspace around the Black Rook throne.',
  },
];

function findPlayer(session: GameSession, actorId: string): Combatant {
  const player = session.party.find(member => member.id === actorId);
  if (!player) throw new Error('That adventurer is not part of this Hunt.');
  return player;
}

function findZone(zoneId: string): FlightZone {
  const zone = flightZones.find(entry => entry.id === zoneId);
  if (!zone) throw new Error('Unknown flight zone.');
  return zone;
}

function seededRange(
  seed: number,
  turnNumber: number,
  salt: number,
  min: number,
  max: number
): number {
  let x = (seed ^ Math.imul(turnNumber + 17, 1664525) ^ salt) >>> 0;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  const span = max - min + 1;
  return min + ((x >>> 0) % span);
}

export function beginFlight(
  sessionInput: GameSession,
  actorId: string,
  zoneId: string,
  riskRestrictedEntry = false
): {
  session: GameSession;
  zone: FlightZone;
  lawful: boolean;
  interceptionAllowed: boolean;
  message: string;
} {
  const session = migrateSessionState(sessionInput);
  const next = structuredClone(session);
  const player = findPlayer(next, actorId);
  const zone = findZone(zoneId);

  if (next.campaignStatus !== 'active') throw new Error('This Hunt has ended.');
  if (player.hp <= 0) throw new Error('A fallen adventurer cannot fly.');
  if (player.isFlying) throw new Error('Land before starting another flight.');
  if (!player.wingsUnlocked) {
    throw new Error('Functional wings have not been earned yet.');
  }
  if (player.flightPermit !== 'licensed') {
    throw new Error('A flight license has not been earned yet.');
  }

  const reputationOk = player.flightReputation >= zone.minimumReputation;
  const lawful = !zone.restricted || reputationOk;

  if (!lawful && !riskRestrictedEntry) {
    throw new Error(
      `Restricted airspace requires reputation ${zone.minimumReputation}. Risk entry is available but authorizes interception.`
    );
  }

  player.isFlying = true;
  player.currentFlightZoneId = zone.id;

  if (!lawful) {
    player.airspaceViolations += 1;
  }

  next.log.push({
    turn: next.turnNumber,
    kind: 'system',
    text: lawful
      ? `${player.name} entered ${zone.name} under a valid flight permit.`
      : `${player.name} entered restricted ${zone.name} without sufficient standing; lawful interception is now authorized.`,
  });
  next.log = next.log.slice(-40);

  return {
    session: next,
    zone,
    lawful,
    interceptionAllowed: !lawful,
    message: lawful
      ? `Flight active in ${zone.name}.`
      : `Risk flight active in ${zone.name}; interception authorized.`,
  };
}

export function landFlight(
  sessionInput: GameSession,
  actorId: string
): { session: GameSession; message: string } {
  const session = migrateSessionState(sessionInput);
  const next = structuredClone(session);
  const player = findPlayer(next, actorId);

  if (!player.isFlying) throw new Error('Adventurer is already grounded.');
  player.isFlying = false;
  player.currentFlightZoneId = '';

  next.log.push({
    turn: next.turnNumber,
    kind: 'system',
    text: `${player.name} landed and cleared active flight status.`,
  });
  next.log = next.log.slice(-40);

  return {
    session: next,
    message: 'Flight ended.',
  };
}

export function interceptRestrictedFlyer(
  sessionInput: GameSession,
  interceptorId: string,
  targetId: string
): {
  session: GameSession;
  bounty: number;
  source: 'target' | 'system';
  message: string;
} {
  const session = migrateSessionState(sessionInput);
  const next = structuredClone(session);
  const interceptor = findPlayer(next, interceptorId);
  const target = findPlayer(next, targetId);

  if (interceptor.id === target.id) {
    throw new Error('An adventurer cannot intercept themselves.');
  }
  if (next.campaignStatus !== 'active' || next.chapter < 2) {
    throw new Error('Interception contracts unlock in active Chapter II or later.');
  }
  if (interceptor.hp <= 0 || target.hp <= 0) throw new Error('Fallen adventurers cannot participate in interception.');
  if (interceptor.isFlying && (!interceptor.wingsUnlocked || interceptor.flightPermit !== 'licensed' || interceptor.currentFlightZoneId !== target.currentFlightZoneId)) {
    throw new Error('Airborne interceptor must be licensed and in the target zone.');
  }
  if (!target.isFlying || !target.currentFlightZoneId) {
    throw new Error('Target is not currently flying.');
  }

  const zone = findZone(target.currentFlightZoneId);
  const targetLawful =
    !zone.restricted ||
    target.flightReputation >= zone.minimumReputation;

  if (targetLawful) {
    throw new Error('Target is flying lawfully; interception bounty denied.');
  }

  let bounty = 0;
  let source: 'target' | 'system';

  const previouslyRewarded = target.lastSystemBountyChapter === next.chapter;
  if (previouslyRewarded) {
    source = 'system';
  } else if (target.cawforgeCoins > 0) {
    bounty = Math.min(500, target.cawforgeCoins);
    target.cawforgeCoins -= bounty;
    source = 'target';
  } else {
    const salt = [...(interceptor.id + ':' + target.id + ':' + zone.id)].reduce((hash, char) => Math.imul(hash ^ char.charCodeAt(0), 16777619), 2166136261) >>> 0;
    bounty = seededRange(
      next.seed,
      next.turnNumber,
      salt,
      10,
      500
    );
    source = 'system';
  }

  if (!previouslyRewarded) {
    target.lastSystemBountyChapter = next.chapter;
    interceptor.cawforgeCoins += bounty;
    interceptor.flightReputation += 5;
  }

  target.isFlying = false;
  target.currentFlightZoneId = '';

  next.log.push({
    turn: next.turnNumber,
    kind: 'system',
    text:
      previouslyRewarded
        ? `${interceptor.name} lawfully grounded ${target.name}; chapter bounty already claimed.`
        : `${interceptor.name} lawfully intercepted ${target.name} in ${zone.name} and received ${bounty} Cawforge Coin (${source}-funded bounty).`,
  });
  next.log = next.log.slice(-40);

  return {
    session: next,
    bounty,
    source,
    message:
      previouslyRewarded
        ? 'Interception confirmed. This target’s chapter bounty was already claimed; no new reward.'
        : `Interception confirmed. ${bounty} Cawforge Coin awarded from ${source === 'target' ? 'target funds' : 'the game-side fallback pool'}.`,
  };
}

export function listFlightZones() {
  return flightZones.map(zone => ({ ...zone }));
}
