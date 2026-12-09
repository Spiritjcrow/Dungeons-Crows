export const TRANSPORT_TARGETS = Object.freeze([
  { id:'authoritative-internet', purpose:'MMO shard replication', externalRequired:false },
  { id:'lan-websocket-quic', purpose:'community/LAN host', externalRequired:false },
  { id:'webrtc', purpose:'peer/relay session adapter', externalRequired:false },
  { id:'mdns', purpose:'local-network discovery where OS permits', externalRequired:false },
  { id:'ble-nearby', purpose:'optional physical-nearby discovery with explicit permission', externalRequired:false },
  { id:'uwb-nearby', purpose:'optional precise proximity on supported hardware', externalRequired:false }
]);

export function transportCapabilityReport(env = globalThis) {
  return {
    online: typeof env?.navigator?.onLine === 'boolean' ? env.navigator.onLine : false,
    broadcastChannel: typeof env?.BroadcastChannel === 'function',
    webRtc: typeof env?.RTCPeerConnection === 'function',
    webSocket: typeof env?.WebSocket === 'function',
    webTransport: typeof env?.WebTransport === 'function',
    physicalNearbyRequiresOptIn: true
  };
}

// Development transport only: synchronizes same-origin tabs on one device.
// It deliberately does not claim to discover separate nearby devices.
export class LocalTabTransport {
  constructor(channelName = 'dc-alpha3-world-fusion') {
    this.channelName = channelName;
    this.channel = null;
    this.handlers = new Set();
  }
  start() {
    if (typeof BroadcastChannel !== 'function' || this.channel) return false;
    this.channel = new BroadcastChannel(this.channelName);
    this.channel.onmessage = e => this.handlers.forEach(h => h(e.data));
    return true;
  }
  onMessage(handler) { this.handlers.add(handler); return () => this.handlers.delete(handler); }
  send(message) { if (this.channel) this.channel.postMessage(message); }
  stop() { this.channel?.close(); this.channel = null; }
}
