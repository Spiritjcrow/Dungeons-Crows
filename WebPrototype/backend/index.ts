import { router, json, error } from '@appdeploy/sdk';
import { resolveTurn, type ActionType } from './game';
import { narrate } from './narrator';
import { protocolDescriptor, withProtocol } from './protocol';
import {
  equipStoreItem,
  purchaseStoreItem,
  storeCatalog,
} from './store';
import {
  beginFlight,
  interceptRestrictedFlyer,
  landFlight,
  listFlightZones,
} from './flight';
import {
  relayVoiceSignal,
  voiceCapabilities,
} from './voice';
import {
  createSession,
  joinSession,
  loadSession,
  saveSession,
} from './sessions';
import {
  notifySubscribers,
  realtimeSubscriptionRoutes,
} from './realtime-subscribers';

function bodyObject(body: unknown): Record<string, unknown> {
  return body && typeof body === 'object'
    ? (body as Record<string, unknown>)
    : {};
}

export const handler = router({
  'GET /api/_healthcheck': [async () => json({ message: 'Success' })],
  'GET /api/protocol': [async () => json(protocolDescriptor)],
  'POST /api/sessions': [
    async ({ body }) => {
      try {
        const data = bodyObject(body);
        const created = await createSession(String(data.name || ''));
        return json(withProtocol(created), 201);
      } catch (err) {
        return error(
          err instanceof Error ? err.message : 'Could not create session.',
          400
        );
      }
    },
  ],
  'POST /api/sessions/join': [
    async ({ body }) => {
      try {
        const data = bodyObject(body);
        const joined = await joinSession(
          String(data.code || ''),
          String(data.name || '')
        );
        await notifySubscribers(
          'game-session',
          joined.session.code,
          joined.session
        );
        return json(withProtocol(joined));
      } catch (err) {
        return error(
          err instanceof Error ? err.message : 'Could not join session.',
          400
        );
      }
    },
  ],
  'GET /api/sessions/:code': [
    async ({ params }) => {
      const stored = await loadSession(params.code || '');
      if (!stored) return error('No hunt exists under that session code.', 404);
      return json(withProtocol({ session: stored.session }));
    },
  ],
  'POST /api/sessions/:code/turn': [
    async ({ params, body }) => {
      try {
        const stored = await loadSession(params.code || '');
        if (!stored)
          return error('No hunt exists under that session code.', 404);

        const data = bodyObject(body);
        const action = String(data.actionType || '') as ActionType;

        if (!['attack', 'defend', 'interact', 'invoke', 'speak'].includes(action))
          return error('Unknown action.', 400);

        const resolution = resolveTurn(stored.session, {
          sessionId: stored.session.code,
          actorId: String(data.actorId || ''),
          actorName: String(data.actorName || '').slice(0, 24),
          actionType: action,
          targetId: data.targetId ? String(data.targetId) : undefined,
          freeformText: data.freeformText
            ? String(data.freeformText).slice(0, 240)
            : undefined,
        });

        if (!resolution.accepted)
          return error(resolution.deterministicResult, 409);

        const narration = await narrate(resolution, stored.session.log);
        resolution.state.lastNarration = narration;

        resolution.state.log.push({
          turn: stored.session.turnNumber,
          kind: 'action',
          text: resolution.deterministicResult,
        });

        resolution.state.log.push({
          turn: stored.session.turnNumber,
          kind: 'dm',
          text: narration,
        });

        resolution.state.log = resolution.state.log.slice(-40);

        await saveSession(stored.id, resolution.state);

        const connectionId = data.connectionId
          ? String(data.connectionId)
          : undefined;

        await notifySubscribers(
          'game-session',
          resolution.state.code,
          resolution.state,
          connectionId
        );

        return json(withProtocol({
          session: resolution.state,
          narration,
          diceRolls: resolution.diceRolls,
          resolvedActionType: action,
        }));
      } catch (err) {
        return error(
          err instanceof Error
            ? err.message
            : 'The turn could not be resolved.',
          500
        );
      }
    },
  ],
  'GET /api/store/season-1': [
    async () => json(withProtocol({ items: storeCatalog() })),
  ],
  'POST /api/sessions/:code/store/purchase': [
    async ({ params, body }) => {
      try {
        const stored = await loadSession(params.code || '');
        if (!stored) return error('No hunt exists under that session code.', 404);
        const data = bodyObject(body);
        const result = purchaseStoreItem(
          stored.session,
          String(data.actorId || ''),
          String(data.itemId || '')
        );
        await saveSession(stored.id, result.session);
        const connectionId = data.connectionId
          ? String(data.connectionId)
          : undefined;
        await notifySubscribers(
          'game-session',
          result.session.code,
          result.session,
          connectionId
        );
        return json(withProtocol(result));
      } catch (err) {
        return error(
          err instanceof Error ? err.message : 'Store purchase failed.',
          400
        );
      }
    },
  ],
  'POST /api/sessions/:code/store/equip': [
    async ({ params, body }) => {
      try {
        const stored = await loadSession(params.code || '');
        if (!stored) return error('No hunt exists under that session code.', 404);
        const data = bodyObject(body);
        const result = equipStoreItem(
          stored.session,
          String(data.actorId || ''),
          String(data.itemId || '')
        );
        await saveSession(stored.id, result.session);
        const connectionId = data.connectionId
          ? String(data.connectionId)
          : undefined;
        await notifySubscribers(
          'game-session',
          result.session.code,
          result.session,
          connectionId
        );
        return json(withProtocol(result));
      } catch (err) {
        return error(
          err instanceof Error ? err.message : 'Store equip failed.',
          400
        );
      }
    },
  ],
  'GET /api/flight/zones': [
    async () => json(withProtocol({ zones: listFlightZones() })),
  ],
  'POST /api/sessions/:code/flight/begin': [
    async ({ params, body }) => {
      try {
        const stored = await loadSession(params.code || '');
        if (!stored) return error('No hunt exists under that session code.', 404);
        const data = bodyObject(body);
        const result = beginFlight(
          stored.session,
          String(data.actorId || ''),
          String(data.zoneId || ''),
          data.riskRestrictedEntry === true
        );
        await saveSession(stored.id, result.session);
        const connectionId = data.connectionId
          ? String(data.connectionId)
          : undefined;
        await notifySubscribers(
          'game-session',
          result.session.code,
          result.session,
          connectionId
        );
        return json(withProtocol(result));
      } catch (err) {
        return error(
          err instanceof Error ? err.message : 'Flight entry failed.',
          400
        );
      }
    },
  ],
  'POST /api/sessions/:code/flight/land': [
    async ({ params, body }) => {
      try {
        const stored = await loadSession(params.code || '');
        if (!stored) return error('No hunt exists under that session code.', 404);
        const data = bodyObject(body);
        const result = landFlight(
          stored.session,
          String(data.actorId || '')
        );
        await saveSession(stored.id, result.session);
        const connectionId = data.connectionId
          ? String(data.connectionId)
          : undefined;
        await notifySubscribers(
          'game-session',
          result.session.code,
          result.session,
          connectionId
        );
        return json(withProtocol(result));
      } catch (err) {
        return error(
          err instanceof Error ? err.message : 'Landing failed.',
          400
        );
      }
    },
  ],
  'POST /api/sessions/:code/flight/intercept': [
    async ({ params, body }) => {
      try {
        const stored = await loadSession(params.code || '');
        if (!stored) return error('No hunt exists under that session code.', 404);
        const data = bodyObject(body);
        const result = interceptRestrictedFlyer(
          stored.session,
          String(data.interceptorId || ''),
          String(data.targetId || '')
        );
        await saveSession(stored.id, result.session);
        const connectionId = data.connectionId
          ? String(data.connectionId)
          : undefined;
        await notifySubscribers(
          'game-session',
          result.session.code,
          result.session,
          connectionId
        );
        return json(withProtocol(result));
      } catch (err) {
        return error(
          err instanceof Error ? err.message : 'Interception failed.',
          400
        );
      }
    },
  ],
  'GET /api/voice/capabilities': [
    async () => json(withProtocol(voiceCapabilities())),
  ],
  'POST /api/sessions/:code/voice/signal': [
    async ({ params, body }) => {
      try {
        const stored = await loadSession(params.code || '');
        if (!stored) return error('No hunt exists under that session code.', 404);
        const data = bodyObject(body);
        const result = await relayVoiceSignal(
          stored.session,
          String(data.connectionId || ''),
          String(data.playerId || ''),
          String(data.kind || ''),
          data.targetPlayerId ? String(data.targetPlayerId) : undefined,
          data.signal
        );
        return json(withProtocol(result));
      } catch (err) {
        return error(
          err instanceof Error ? err.message : 'Voice signaling failed.',
          400
        );
      }
    },
  ],
  ...realtimeSubscriptionRoutes,
});
