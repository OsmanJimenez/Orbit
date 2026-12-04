export const ORBIT_BRIDGE_PROTOCOL = 'orbit.bridge.v1' as const;

export type AppToHostEventType =
  | 'APP_READY'
  | 'APP_BUSY'
  | 'APP_IDLE'
  | 'APP_DIRTY'
  | 'APP_ERROR'
  | 'APP_ROUTE_CHANGED'
  | 'APP_REQUEST_FOCUS'
  | 'APP_CLOSE_RESPONSE';

export type HostToAppEventType =
  | 'HOST_INIT'
  | 'HOST_THEME_CHANGED'
  | 'HOST_VISIBILITY_CHANGED'
  | 'HOST_CLOSE_REQUESTED';

export interface OrbitAppMessage {
  readonly protocol: typeof ORBIT_BRIDGE_PROTOCOL;
  readonly type: AppToHostEventType;
  readonly payload?: Readonly<Record<string, unknown>>;
}

export interface OrbitHostMessage {
  readonly protocol: typeof ORBIT_BRIDGE_PROTOCOL;
  readonly type: HostToAppEventType;
  readonly payload?: Readonly<Record<string, unknown>>;
}

const VALID_APP_EVENT_TYPES = new Set<string>([
  'APP_READY',
  'APP_BUSY',
  'APP_IDLE',
  'APP_DIRTY',
  'APP_ERROR',
  'APP_ROUTE_CHANGED',
  'APP_REQUEST_FOCUS',
  'APP_CLOSE_RESPONSE',
]);

export function parseAppBridgeMessage(raw: unknown): OrbitAppMessage | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj['protocol'] !== ORBIT_BRIDGE_PROTOCOL) return null;
  if (typeof obj['type'] !== 'string' || !VALID_APP_EVENT_TYPES.has(obj['type'])) {
    return null;
  }
  const payload =
    obj['payload'] && typeof obj['payload'] === 'object' && !Array.isArray(obj['payload'])
      ? (obj['payload'] as Record<string, unknown>)
      : undefined;

  return {
    protocol: ORBIT_BRIDGE_PROTOCOL,
    type: obj['type'] as AppToHostEventType,
    payload,
  };
}
