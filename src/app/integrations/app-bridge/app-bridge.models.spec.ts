import { describe, expect, it } from 'vitest';
import { ORBIT_BRIDGE_PROTOCOL, parseAppBridgeMessage } from './app-bridge.models';

describe('parseAppBridgeMessage', () => {
  it('accepts valid versioned bridge events', () => {
    const msg = parseAppBridgeMessage({
      protocol: ORBIT_BRIDGE_PROTOCOL,
      type: 'APP_BUSY',
      payload: { reason: 'Exportando vídeo' },
    });
    expect(msg).toEqual({
      protocol: 'orbit.bridge.v1',
      type: 'APP_BUSY',
      payload: { reason: 'Exportando vídeo' },
    });
  });

  it('rejects unknown protocols, unknown event types, and primitives', () => {
    expect(parseAppBridgeMessage(null)).toBeNull();
    expect(parseAppBridgeMessage('APP_READY')).toBeNull();
    expect(parseAppBridgeMessage({ protocol: 'other', type: 'APP_READY' })).toBeNull();
    expect(parseAppBridgeMessage({ protocol: ORBIT_BRIDGE_PROTOCOL, type: 'APP_HACK' })).toBeNull();
  });
});
