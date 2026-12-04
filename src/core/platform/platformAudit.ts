import { createStore } from '../api/persistedStore';
import { randomRecordId } from '../api/recordId';
import { PLATFORM_REVIEWER } from './operators';

export interface PlatformEvent {
  id: string;
  at: string;
  area: string;
  subject: string;
  action: string;
  actor: string;
  reason?: string;
}

export const platformAudit = createStore<PlatformEvent[]>('platform-audit', () => []);

export function logPlatform(area: string, subject: string, action: string, reason?: string, actor = PLATFORM_REVIEWER.name) {
  const event = { id: randomRecordId(), at: new Date().toISOString(), area, subject, action, actor, reason };
  platformAudit.set((previous) => [event, ...previous]);
}
