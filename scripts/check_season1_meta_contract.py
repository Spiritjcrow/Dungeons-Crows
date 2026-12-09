#!/usr/bin/env python3
from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parents[1]
errors: list[str] = []


def require(condition: bool, message: str) -> None:
    if not condition:
        errors.append(message)


def text(path: str) -> str:
    target = ROOT / path
    require(target.exists(), f"Missing required file: {path}")
    if not target.exists():
        return ""
    return target.read_text(encoding="utf-8")


game = text("WebPrototype/backend/game.ts")
store = text("WebPrototype/backend/store.ts")
flight = text("WebPrototype/backend/flight.ts")
voice = text("WebPrototype/backend/voice.ts")
index = text("WebPrototype/backend/index.ts")
protocol = text("WebPrototype/backend/protocol.ts")
types = text("WebPrototype/src/gameTypes.ts")
session_hook = text("WebPrototype/src/useGameSession.ts")
app = text("WebPrototype/src/App.tsx")
store_panel = text("WebPrototype/src/components/StorePanel.tsx")
flight_panel = text("WebPrototype/src/components/FlightPanel.tsx")
voice_hook = text("WebPrototype/src/usePartyVoiceChat.ts")
voice_panel = text("WebPrototype/src/components/VoiceChatPanel.tsx")

required_player_fields = [
    "cawforgeCoins",
    "ownedItemIds",
    "equippedItemIds",
    "wingsUnlocked",
    "flightPermit",
    "flightReputation",
    "isFlying",
    "currentFlightZoneId",
    "airspaceViolations",
]
for field in required_player_fields:
    require(
        field in game,
        f"Canonical GameSession combatant state missing {field}",
    )
    require(
        field in protocol,
        f"Protocol descriptor missing {field}",
    )
    require(
        field in types,
        f"Frontend Combatant type missing {field}",
    )

require(
    "member.wingsUnlocked = true" in game
    and "member.flightPermit = 'licensed'" in game,
    "Chapter I does not earn functional wings and flight license",
)
require(
    "awardCoinsToLiving(session, 25)" in game
    and "awardCoinsToLiving(session, 50)" in game
    and "awardCoinsToLiving(session, 100)" in game,
    "Campaign does not award staged Cawforge progression",
)

for token in (
    "purchaseStoreItem",
    "equipStoreItem",
    "gameplayStatImpact: false",
    "premium-preview",
    "Real-money monetization is not enabled",
    "starter-iron-feathers",
    "ember-wing-skin",
    "stormglass-wings",
):
    require(token in store, f"Season 1 store missing: {token}")

require(
    "if (item.category === 'wings' && !player.wingsUnlocked)" in store,
    "Wing cosmetics can equip before functional wings are earned",
)
require(
    "player.cawforgeCoins -= price" in store,
    "Cawforge purchase does not debit the canonical wallet",
)

for token in (
    "ravenwatch-inner-airspace",
    "black-rook-crown-airspace",
    "riskRestrictedEntry",
    "interceptRestrictedFlyer",
    "seededRange(",
    "10,",
    "500",
    "target.cawforgeCoins -= bounty",
    "interceptor.flightReputation += 5",
):
    require(token in flight, f"Flight/interception engine missing: {token}")

require(
    "target.isFlying = false" in flight
    and "target.currentFlightZoneId = ''" in flight,
    "Successful interception does not ground the target",
)

for token in (
    "party-webrtc",
    "pushToTalkSupported: true",
    "muteSupported: true",
    "deafenSupported: true",
    "recordingStoredByGame: false",
    "notifySubscribers(",
    "'voice-session'",
    "session.party.find",
):
    require(token in voice, f"Voice signaling backend missing: {token}")

endpoint_tokens = [
    "'GET /api/store/season-1'",
    "'POST /api/sessions/:code/store/purchase'",
    "'POST /api/sessions/:code/store/equip'",
    "'GET /api/flight/zones'",
    "'POST /api/sessions/:code/flight/begin'",
    "'POST /api/sessions/:code/flight/land'",
    "'POST /api/sessions/:code/flight/intercept'",
    "'GET /api/voice/capabilities'",
    "'POST /api/sessions/:code/voice/signal'",
]
for token in endpoint_tokens:
    require(token in index, f"Backend route missing: {token}")

for token in (
    "storeItems",
    "flightZones",
    "purchaseItem",
    "equipItem",
    "beginFlight",
    "landFlight",
    "interceptFlyer",
):
    require(token in session_hook, f"Browser session hook missing: {token}")

require(
    "StorePanel" in app
    and "FlightPanel" in app
    and "VoiceChatPanel" in app,
    "Game shell does not render all Season 1 meta panels",
)
require(
    "onPurchase={game.purchaseItem}" in app
    and "onEquip={game.equipItem}" in app,
    "Store panel is not wired to real mutations",
)
require(
    "onBegin={game.beginFlight}" in app
    and "onLand={game.landFlight}" in app
    and "onIntercept={game.interceptFlyer}" in app,
    "Flight panel is not wired to real mutations",
)

require(
    "Preview only" in store_panel
    and "onPurchase(item.id)" in store_panel
    and "onEquip(item.id)" in store_panel,
    "Store UI does not distinguish preview and real ownership actions",
)
require(
    "Risk Restricted Entry" in flight_panel
    and "onIntercept(target.id)" in flight_panel,
    "Flight UI does not expose real restricted-entry/interception paths",
)

for token in (
    "getUserMedia",
    "RTCPeerConnection",
    "voice-session",
    "getAudioTracks",
    "connection.disconnect()",
    "track.stop()",
):
    require(token in voice_hook, f"WebRTC voice client missing: {token}")

require(
    'input, textarea, select, [contenteditable="true"]' in voice_panel,
    "Push-to-talk can still intercept typing controls",
)
require(
    "Enable Voice Chat" in voice_panel
    and "Disconnect" in voice_panel
    and "PTT: Hold T" in voice_panel,
    "Voice UI is missing real lifecycle/PTT controls",
)

tests_path = ROOT / "WebPrototype/tests/tests.json"
try:
    tests = json.loads(tests_path.read_text(encoding="utf-8"))
    test_names = {item.get("name", "") for item in tests}
except Exception as exc:
    tests = []
    test_names = set()
    errors.append(f"Invalid browser acceptance test JSON: {exc}")

for expected in (
    "Season 1 cosmetics purchase and equip remain non-pay-to-win",
    "Restricted flight entry and lawful interception use canonical Cawforge",
    "Party voice requires explicit enable and supports mute deafen and PTT",
):
    require(
        expected in test_names,
        f"Missing acceptance definition: {expected}",
    )

if errors:
    print("Dungeons & Crows Season 1 meta contract FAILED:")
    for error in errors:
        print(f" - {error}")
    sys.exit(1)

print("Dungeons & Crows Season 1 meta contract OK")
print(" store=authoritative-cosmetics")
print(" economy=cawforge")
print(" flight=licensed-restricted-interception")
print(" bounty=deterministic-10-500-fallback")
print(" voice=party-webrtc-no-backend-recording")
