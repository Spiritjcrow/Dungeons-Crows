# Dungeons & Crows — Neighborhood World Fusion / Continuity Contract

## Purpose
Dungeons & Crows must keep operating if any commercial engine, social platform, cloud service, discovery SDK, relay provider, or plugin disappears.

## Two meanings of “nearby”
1. **In-world proximity**: players whose characters enter overlapping areas of interest automatically receive one authoritative shared region state.
2. **Physical device proximity**: optional discovery through LAN/mDNS, BLE, or UWB where the OS permits it. This is never required for gameplay and must be explicitly enabled by the player.

The game must not silently use physical location merely because two characters are close in the fictional world.

## Shared-region model
When peers enter the fusion radius:
- combat, inventory, quest progression, drops, and ownership remain server/host authoritative;
- character motion is owner-authoritative subject to host validation;
- reactive visual environment patches (ink, mud, deformation, heat) may merge deterministically;
- cosmetic particles remain local and need not be replicated;
- event-ledger entries deduplicate by stable event ID.

This prevents item duplication and divergent combat state while still allowing the environment to appear continuously alive across clients.

## Transport ladder
1. Official authoritative MMO shard.
2. Community/self-hosted shard.
3. LAN authoritative host.
4. Direct/WebRTC session where available.
5. Offline single-player world.

Transport failure reduces connectivity; it must not invalidate the campaign.

## Renderer independence
World state is canonical. Unreal, Unity, WebGPU, Canvas, SVFE native renderer, or streamed-video clients consume the same world snapshots. No renderer owns the save format.

## Alpha 3 limitation
The included browser prototype uses BroadcastChannel only as a **same-device / same-origin multi-tab synchronization test**. It does not claim to discover other physical devices. Cross-device transport requires the production server/LAN/WebRTC adapter or an explicitly permissioned nearby-device adapter.
