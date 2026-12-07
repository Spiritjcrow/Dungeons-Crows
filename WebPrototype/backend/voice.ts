import { notifySubscribers } from './realtime-subscribers';
import { type GameSession } from './game';

export type VoiceSignalKind =
  | 'announce'
  | 'offer'
  | 'answer'
  | 'ice'
  | 'leave';

export type VoiceSignal = {
  kind: VoiceSignalKind;
  fromPlayerId: string;
  targetPlayerId?: string;
  signal?: unknown;
};

const allowedKinds = new Set<VoiceSignalKind>([
  'announce',
  'offer',
  'answer',
  'ice',
  'leave',
]);

export function voiceCapabilities() {
  return {
    mode: 'party-webrtc',
    maxPartySize: 4,
    pushToTalkSupported: true,
    muteSupported: true,
    deafenSupported: true,
    recordingStoredByGame: false,
    signalingEntityType: 'voice-session',
  };
}

export async function relayVoiceSignal(
  session: GameSession,
  connectionId: string,
  playerId: string,
  kindInput: string,
  targetPlayerId?: string,
  signal?: unknown
) {
  const kind = kindInput as VoiceSignalKind;

  if (!allowedKinds.has(kind)) {
    throw new Error('Unknown voice signaling event.');
  }

  const member = session.party.find(player => player.id === playerId);
  if (!member) {
    throw new Error('Voice signaling is limited to Hunt party members.');
  }

  if (targetPlayerId) {
    const target = session.party.find(player => player.id === targetPlayerId);
    if (!target) {
      throw new Error('Voice target is not part of this Hunt.');
    }
  }

  if (!connectionId) {
    throw new Error('Voice signaling requires an active realtime connection.');
  }

  const payload: VoiceSignal = {
    kind,
    fromPlayerId: playerId,
    targetPlayerId: targetPlayerId || undefined,
    signal,
  };

  await notifySubscribers(
    'voice-session',
    session.code,
    payload,
    connectionId
  );

  return { ok: true, relayed: kind };
}
