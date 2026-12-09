export const WORLD_FUSION_PROTOCOL = 'dc-wfp/1';

export function regionKey(position, regionSize = 192) {
  const x = Math.floor((position?.x || 0) / regionSize);
  const y = Math.floor((position?.y || 0) / regionSize);
  const z = Math.floor((position?.z || 0) / regionSize);
  return `${x}:${y}:${z}`;
}

export function distance3(a, b) {
  return Math.hypot((a?.x||0)-(b?.x||0), (a?.y||0)-(b?.y||0), (a?.z||0)-(b?.z||0));
}

export function shouldFuse(localPeer, remotePeer, radius = 180) {
  if (!localPeer || !remotePeer) return false;
  if (localPeer.worldId !== remotePeer.worldId || localPeer.shardId !== remotePeer.shardId) return false;
  return distance3(localPeer.position, remotePeer.position) <= radius;
}

export function electAuthority(peerIds = []) {
  return [...new Set(peerIds.filter(Boolean))].sort()[0] || null;
}

function entityWinner(a, b) {
  if (!a) return b;
  if (!b) return a;
  const ar = Number(a.revision || 0), br = Number(b.revision || 0);
  if (ar !== br) return br > ar ? b : a;
  const at = Number(a.updatedAt || 0), bt = Number(b.updatedAt || 0);
  if (at !== bt) return bt > at ? b : a;
  return String(b.authority || '').localeCompare(String(a.authority || '')) > 0 ? b : a;
}

export function mergeEntitySets(localEntities = [], incomingEntities = []) {
  const map = new Map();
  for (const e of localEntities) if (e?.id) map.set(e.id, e);
  for (const e of incomingEntities) if (e?.id) map.set(e.id, entityWinner(map.get(e.id), e));
  return [...map.values()].filter(e => !e.tombstone).sort((a,b)=>String(a.id).localeCompare(String(b.id)));
}

export function mergeEventLedgers(localEvents = [], incomingEvents = []) {
  const map = new Map();
  for (const e of [...localEvents, ...incomingEvents]) if (e?.eventId) map.set(e.eventId, e);
  return [...map.values()].sort((a,b)=>(a.tick||0)-(b.tick||0) || String(a.eventId).localeCompare(String(b.eventId)));
}

export function mergeWorldSnapshots(local, incoming) {
  if (!incoming) return local;
  if (!local) return incoming;
  if (local.protocol !== WORLD_FUSION_PROTOCOL || incoming.protocol !== WORLD_FUSION_PROTOCOL) return local;
  if (local.worldId !== incoming.worldId || local.shardId !== incoming.shardId) return local;
  return {
    ...local,
    revision: Math.max(local.revision || 0, incoming.revision || 0),
    authority: electAuthority([local.authority, incoming.authority]),
    entities: mergeEntitySets(local.entities, incoming.entities),
    events: mergeEventLedgers(local.events, incoming.events),
    reactivePatches: [...(local.reactivePatches || []), ...(incoming.reactivePatches || [])].slice(-64)
  };
}

export function createPeerAdvertisement({ peerId, worldId, shardId = 'public-1', position, capabilities = [] }) {
  return {
    protocol: WORLD_FUSION_PROTOCOL,
    peerId,
    worldId,
    shardId,
    position: { x:position?.x||0, y:position?.y||0, z:position?.z||0 },
    region: regionKey(position),
    capabilities: [...new Set(capabilities)].sort(),
    ts: Date.now()
  };
}

export function createWorldSnapshot({ worldId, shardId = 'public-1', authority, revision = 0, entities = [], events = [], reactivePatches = [] }) {
  return { protocol:WORLD_FUSION_PROTOCOL, worldId, shardId, authority, revision, entities, events, reactivePatches };
}

export const MERGE_AUTHORITY_RULES = Object.freeze({
  combat: 'authoritative-host-or-server',
  inventory: 'authoritative-host-or-server',
  questProgress: 'authoritative-host-or-server',
  characterPosition: 'owner-authoritative-with-server-validation',
  environmentalInk: 'max-intensity-patch-merge',
  cosmeticParticles: 'local-only',
  annotations: 'event-ledger-deduplicated'
});
