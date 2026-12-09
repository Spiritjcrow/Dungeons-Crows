import {
  Headphones,
  Mic,
  MicOff,
  Radio,
  VolumeX,
} from 'lucide-react';
import { useEffect } from 'react';
import { usePartyVoiceChat } from '../usePartyVoiceChat';

export function VoiceChatPanel({
  sessionCode,
  playerId,
}: {
  sessionCode: string;
  playerId: string;
}) {
  const voice =
    usePartyVoiceChat(
      sessionCode,
      playerId
    );

  useEffect(() => {
    if (
      voice.status !== 'live' ||
      !voice.pushToTalk
    ) {
      return;
    }

    const isTypingTarget = (target: EventTarget | null) => {
      const element = target as HTMLElement | null;
      return Boolean(
        element?.closest(
          'input, textarea, select, [contenteditable="true"]'
        )
      );
    };

    const down = (event: KeyboardEvent) => {
      if (
        event.code === 'KeyT' &&
        !isTypingTarget(event.target)
      ) {
        event.preventDefault();
        voice.setTalking(true);
      }
    };

    const up = (event: KeyboardEvent) => {
      if (
        event.code === 'KeyT' &&
        !isTypingTarget(event.target)
      ) {
        event.preventDefault();
        voice.setTalking(false);
      }
    };

    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);

    return () => {
      window.removeEventListener(
        'keydown',
        down
      );
      window.removeEventListener(
        'keyup',
        up
      );
      voice.setTalking(false);
    };
  }, [
    voice.status,
    voice.pushToTalk,
    voice.setTalking,
  ]);

  return (
    <section className="panel meta-panel voice-panel">
      <div className="meta-heading">
        <div>
          <p className="panel-title">Party Voice</p>
          <strong>
            {voice.status === 'live'
              ? 'Peer-to-peer party channel'
              : 'Voice disabled'}
          </strong>
        </div>

        <div className="flight-status">
          <Radio size={14} />
          {voice.status.toUpperCase()}
        </div>
      </div>

      {voice.status === 'off' ? (
        <button
          className="voice-enable"
          onClick={voice.start}
        >
          <Mic size={15} />
          Enable Voice Chat
        </button>
      ) : voice.status === 'connecting' ? (
        <p className="tiny">
          Opening microphone and party channel…
        </p>
      ) : (
        <>
          <div className="voice-controls">
            <button
              className={voice.muted ? 'active' : ''}
              onClick={() =>
                voice.setMuted(!voice.muted)
              }
            >
              {voice.muted ? (
                <MicOff size={14} />
              ) : (
                <Mic size={14} />
              )}
              {voice.muted ? 'Muted' : 'Mute'}
            </button>

            <button
              className={
                voice.deafened ? 'active' : ''
              }
              onClick={() =>
                voice.setDeafened(
                  !voice.deafened
                )
              }
            >
              {voice.deafened ? (
                <VolumeX size={14} />
              ) : (
                <Headphones size={14} />
              )}
              {voice.deafened
                ? 'Deafened'
                : 'Deafen'}
            </button>

            <button
              className={
                voice.pushToTalk ? 'active' : ''
              }
              onClick={() =>
                voice.setPushToTalk(
                  !voice.pushToTalk
                )
              }
            >
              <Radio size={14} />
              {voice.pushToTalk
                ? 'PTT: Hold T'
                : 'Open Mic'}
            </button>

            <button
              onClick={voice.stop}
            >
              Disconnect
            </button>
          </div>

          <p className="tiny">
            Connected peers: {voice.peerCount}. The game
            relays signaling only; voice audio is not
            stored by the game backend.
          </p>
        </>
      )}

      {voice.error && (
        <p className="error-banner">
          {voice.error}
        </p>
      )}
    </section>
  );
}
