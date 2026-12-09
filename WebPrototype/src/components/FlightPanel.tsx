import { Crosshair, Feather, PlaneLanding, ShieldAlert } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  type FlightZone,
  type GameSession,
} from '../gameTypes';

export function FlightPanel({
  session,
  playerId,
  zones,
  busy,
  onBegin,
  onLand,
  onIntercept,
}: {
  session: GameSession;
  playerId: string;
  zones: FlightZone[];
  busy: boolean;
  onBegin: (
    zoneId: string,
    riskRestrictedEntry?: boolean
  ) => Promise<unknown>;
  onLand: () => Promise<unknown>;
  onIntercept: (targetId: string) => Promise<unknown>;
}) {
  const player =
    session.party.find(member => member.id === playerId);

  const [zoneId, setZoneId] = useState(
    zones[0]?.id || ''
  );

  const selectedZone =
    zones.find(zone => zone.id === zoneId) ||
    zones[0] ||
    null;

  const interceptable = useMemo(() => {
    return session.party.filter(target => {
      if (target.id === playerId || !target.isFlying)
        return false;

      const zone = zones.find(
        entry =>
          entry.id === target.currentFlightZoneId
      );

      return Boolean(
        zone?.restricted &&
        target.flightReputation <
          zone.minimumReputation
      );
    });
  }, [session.party, zones, playerId]);

  if (!player) return null;

  const lawful =
    selectedZone &&
    (!selectedZone.restricted ||
      player.flightReputation >=
        selectedZone.minimumReputation);

  return (
    <section className="panel meta-panel flight-panel">
      <div className="meta-heading">
        <div>
          <p className="panel-title">Flight Authority</p>
          <strong>
            {player.wingsUnlocked
              ? 'Functional wings earned'
              : 'Functional wings locked'}
          </strong>
        </div>

        <div className="flight-status">
          <Feather size={15} />
          {player.isFlying
            ? 'AIRBORNE'
            : player.flightPermit.toUpperCase()}
        </div>
      </div>

      <div className="flight-stats">
        <span>Reputation {player.flightReputation}</span>
        <span>Violations {player.airspaceViolations}</span>
        <span>
          Zone {player.currentFlightZoneId || 'grounded'}
        </span>
      </div>

      {!player.wingsUnlocked ? (
        <p className="tiny">
          Complete Chapter I to earn functional wings
          and the first flight license. Store wing items
          remain cosmetic.
        </p>
      ) : (
        <>
          <label className="meta-label">
            Flight zone
            <select
              value={selectedZone?.id || ''}
              onChange={event =>
                setZoneId(event.target.value)
              }
            >
              {zones.map(zone => (
                <option value={zone.id} key={zone.id}>
                  {zone.name}
                  {zone.restricted
                    ? ' · restricted'
                    : ''}
                </option>
              ))}
            </select>
          </label>

          {selectedZone && (
            <div className="zone-card">
              <strong>{selectedZone.name}</strong>
              <p>{selectedZone.description}</p>
              <span className="tiny">
                Minimum reputation:{' '}
                {selectedZone.minimumReputation}
              </span>
            </div>
          )}

          <div className="meta-actions">
            {!player.isFlying && selectedZone && lawful && (
              <button
                disabled={busy}
                onClick={() =>
                  onBegin(selectedZone.id, false)
                }
              >
                <Feather size={14} />
                Begin Flight
              </button>
            )}

            {!player.isFlying &&
              selectedZone &&
              !lawful && (
                <button
                  className="danger-action"
                  disabled={busy}
                  onClick={() =>
                    onBegin(selectedZone.id, true)
                  }
                >
                  <ShieldAlert size={14} />
                  Risk Restricted Entry
                </button>
              )}

            {player.isFlying && (
              <button
                disabled={busy}
                onClick={onLand}
              >
                <PlaneLanding size={14} />
                Land
              </button>
            )}
          </div>
        </>
      )}

      {interceptable.length > 0 && (
        <div className="intercept-list">
          <p className="panel-title">
            Lawful Interception
          </p>
          {interceptable.map(target => (
            <button
              key={target.id}
              disabled={busy}
              onClick={() => onIntercept(target.id)}
            >
              <Crosshair size={14} />
              Intercept {target.name}
            </button>
          ))}

          <p className="tiny">
            Target-funded bounties transfer up to 500
            Cawforge. Broke unlawful flyers trigger a
            deterministic game-side bounty from 10–500.
          </p>
        </div>
      )}
    </section>
  );
}
