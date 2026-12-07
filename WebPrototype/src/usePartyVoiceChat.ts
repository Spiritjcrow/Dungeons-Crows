import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ws } from '@appdeploy/client';

type VoiceStatus =
  | 'off'
  | 'connecting'
  | 'live'
  | 'error';

type SignalEnvelope = {
  kind: 'announce' | 'offer' | 'answer' | 'ice' | 'leave';
  fromPlayerId: string;
  targetPlayerId?: string;
  signal?: RTCSessionDescriptionInit | RTCIceCandidateInit;
};

export function usePartyVoiceChat(
  sessionCode: string,
  playerId: string
) {
  const [status, setStatus] =
    useState<VoiceStatus>('off');
  const [muted, setMutedState] = useState(false);
  const [deafened, setDeafenedState] = useState(false);
  const [pushToTalk, setPushToTalkState] = useState(false);
  const [peerCount, setPeerCount] = useState(0);
  const [error, setError] = useState('');

  const connectionRef =
    useRef<ReturnType<typeof ws.connect> | null>(null);
  const connectionIdRef = useRef('');
  const streamRef = useRef<MediaStream | null>(null);
  const peersRef =
    useRef<Map<string, RTCPeerConnection>>(new Map());
  const audioRef =
    useRef<Map<string, HTMLAudioElement>>(new Map());
  const mutedRef = useRef(false);
  const deafenedRef = useRef(false);
  const pushToTalkRef = useRef(false);
  const talkingRef = useRef(false);

  const syncLocalTrack = useCallback(() => {
    const stream = streamRef.current;
    if (!stream) return;

    const enabled =
      !mutedRef.current &&
      (!pushToTalkRef.current ||
        talkingRef.current);

    for (const track of stream.getAudioTracks())
      track.enabled = enabled;
  }, []);

  const setMuted = useCallback(
    (value: boolean) => {
      mutedRef.current = value;
      setMutedState(value);
      syncLocalTrack();
    },
    [syncLocalTrack]
  );

  const setDeafened = useCallback(
    (value: boolean) => {
      deafenedRef.current = value;
      setDeafenedState(value);

      for (const audio of audioRef.current.values())
        audio.muted = value;
    },
    []
  );

  const setPushToTalk = useCallback(
    (value: boolean) => {
      pushToTalkRef.current = value;
      setPushToTalkState(value);
      syncLocalTrack();
    },
    [syncLocalTrack]
  );

  const setTalking = useCallback(
    (value: boolean) => {
      talkingRef.current = value;
      syncLocalTrack();
    },
    [syncLocalTrack]
  );

  const stop = useCallback(async () => {
    const connection = connectionRef.current;
    const connectionId = connectionIdRef.current;

    if (connection && connectionId && sessionCode) {
      api.post(
        '/api/sessions/' +
          sessionCode +
          '/voice/signal',
        {
          connectionId,
          playerId,
          kind: 'leave',
        }
      ).catch(() => undefined);

      api.post('/api/subscriptions/remove', {
        entity_type: 'voice-session',
        entity_id: sessionCode,
        connection_id: connectionId,
      }).catch(() => undefined);
    }

    for (const peer of peersRef.current.values())
      peer.close();
    peersRef.current.clear();

    for (const audio of audioRef.current.values()) {
      audio.pause();
      audio.srcObject = null;
      audio.remove();
    }
    audioRef.current.clear();

    streamRef.current
      ?.getTracks()
      .forEach(track => track.stop());

    streamRef.current = null;

    if (connection)
      connection.disconnect();

    connectionRef.current = null;
    connectionIdRef.current = '';
    setPeerCount(0);
    setStatus('off');
  }, [sessionCode, playerId]);

  const start = useCallback(async () => {
    if (!sessionCode || !playerId)
      return;

    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof RTCPeerConnection === 'undefined'
    ) {
      setError('WebRTC voice is unavailable in this browser.');
      setStatus('error');
      return;
    }

    setError('');
    setStatus('connecting');

    try {
      const stream =
        await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });

      streamRef.current = stream;
      syncLocalTrack();

      const connection = ws.connect();
      connectionRef.current = connection;

      const sendSignal = async (
        kind: SignalEnvelope['kind'],
        targetPlayerId?: string,
        signal?: SignalEnvelope['signal']
      ) => {
        const connectionId =
          connectionIdRef.current;

        if (!connectionId)
          return;

        await api.post(
          '/api/sessions/' +
            sessionCode +
            '/voice/signal',
          {
            connectionId,
            playerId,
            kind,
            targetPlayerId,
            signal,
          }
        );
      };

      const removePeer = (remotePlayerId: string) => {
        peersRef.current.get(remotePlayerId)?.close();
        peersRef.current.delete(remotePlayerId);

        const audio =
          audioRef.current.get(remotePlayerId);
        if (audio) {
          audio.pause();
          audio.srcObject = null;
          audio.remove();
        }
        audioRef.current.delete(remotePlayerId);

        setPeerCount(peersRef.current.size);
      };

      const ensurePeer = (
        remotePlayerId: string
      ) => {
        const existing =
          peersRef.current.get(remotePlayerId);
        if (existing)
          return existing;

        const peer = new RTCPeerConnection({
          iceServers: [
            {
              urls: 'stun:stun.l.google.com:19302',
            },
          ],
        });

        for (const track of stream.getTracks())
          peer.addTrack(track, stream);

        peer.onicecandidate = event => {
          if (!event.candidate) return;
          void sendSignal(
            'ice',
            remotePlayerId,
            event.candidate.toJSON()
          );
        };

        peer.ontrack = event => {
          const remoteStream =
            event.streams[0];
          if (!remoteStream)
            return;

          let audio =
            audioRef.current.get(remotePlayerId);

          if (!audio) {
            audio =
              document.createElement('audio');
            audio.autoplay = true;
            audio.playsInline = true;
            audio.dataset.voicePeer =
              remotePlayerId;
            audio.style.display = 'none';
            document.body.appendChild(audio);
            audioRef.current.set(
              remotePlayerId,
              audio
            );
          }

          audio.srcObject = remoteStream;
          audio.muted = deafenedRef.current;
          void audio.play().catch(() => undefined);
        };

        peer.onconnectionstatechange = () => {
          if (
            peer.connectionState === 'failed' ||
            peer.connectionState === 'closed' ||
            peer.connectionState === 'disconnected'
          ) {
            removePeer(remotePlayerId);
          }
        };

        peersRef.current.set(
          remotePlayerId,
          peer
        );
        setPeerCount(peersRef.current.size);
        return peer;
      };

      connection.onMessage(message => {
        if (message?.type !== 'entity.update')
          return;

        const payload = message.payload;

        if (
          payload?.entity_type !==
            'voice-session' ||
          payload?.entity_id !== sessionCode ||
          !payload?.data
        ) {
          return;
        }

        const signal =
          payload.data as SignalEnvelope;

        if (
          signal.fromPlayerId === playerId ||
          (signal.targetPlayerId &&
            signal.targetPlayerId !== playerId)
        ) {
          return;
        }

        const remoteId =
          signal.fromPlayerId;

        void (async () => {
          if (signal.kind === 'leave') {
            removePeer(remoteId);
            return;
          }

          const peer =
            ensurePeer(remoteId);

          if (signal.kind === 'announce') {
            if (playerId < remoteId) {
              const offer =
                await peer.createOffer();
              await peer.setLocalDescription(
                offer
              );
              await sendSignal(
                'offer',
                remoteId,
                offer
              );
            }
            return;
          }

          if (
            signal.kind === 'offer' &&
            signal.signal
          ) {
            await peer.setRemoteDescription(
              new RTCSessionDescription(
                signal.signal as RTCSessionDescriptionInit
              )
            );
            const answer =
              await peer.createAnswer();
            await peer.setLocalDescription(
              answer
            );
            await sendSignal(
              'answer',
              remoteId,
              answer
            );
            return;
          }

          if (
            signal.kind === 'answer' &&
            signal.signal
          ) {
            await peer.setRemoteDescription(
              new RTCSessionDescription(
                signal.signal as RTCSessionDescriptionInit
              )
            );
            return;
          }

          if (
            signal.kind === 'ice' &&
            signal.signal
          ) {
            await peer.addIceCandidate(
              new RTCIceCandidate(
                signal.signal as RTCIceCandidateInit
              )
            );
          }
        })().catch(err => {
          setError(
            err instanceof Error
              ? err.message
              : 'Voice peer negotiation failed.'
          );
        });
      });

      await connection.ready;

      const connectionId =
        connection.connectionId || '';

      if (!connectionId)
        throw new Error(
          'Voice realtime connection has no connection ID.'
        );

      connectionIdRef.current =
        connectionId;

      await api.post(
        '/api/subscriptions',
        {
          entity_type: 'voice-session',
          entity_id: sessionCode,
          connection_id: connectionId,
        }
      );

      await sendSignal('announce');
      setStatus('live');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Voice chat could not start.'
      );
      setStatus('error');
      await stop();
      setStatus('error');
    }
  }, [
    sessionCode,
    playerId,
    stop,
    syncLocalTrack,
  ]);

  useEffect(() => {
    return () => {
      const connection = connectionRef.current;
      const connectionId = connectionIdRef.current;

      if (connection && connectionId && sessionCode) {
        void api.post(
          '/api/sessions/' +
            sessionCode +
            '/voice/signal',
          {
            connectionId,
            playerId,
            kind: 'leave',
          }
        ).catch(() => undefined);

        void api.post(
          '/api/subscriptions/remove',
          {
            entity_type: 'voice-session',
            entity_id: sessionCode,
            connection_id: connectionId,
          }
        ).catch(() => undefined);
      }

      for (const peer of peersRef.current.values())
        peer.close();
      peersRef.current.clear();

      for (const audio of audioRef.current.values()) {
        audio.pause();
        audio.srcObject = null;
        audio.remove();
      }
      audioRef.current.clear();

      streamRef.current
        ?.getTracks()
        .forEach(track => track.stop());

      streamRef.current = null;

      if (connection)
        connection.disconnect();

      connectionRef.current = null;
      connectionIdRef.current = '';
    };
  }, [sessionCode, playerId]);

  return {
    status,
    muted,
    deafened,
    pushToTalk,
    peerCount,
    error,
    start,
    stop,
    setMuted,
    setDeafened,
    setPushToTalk,
    setTalking,
  };
}
