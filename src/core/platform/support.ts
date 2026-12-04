import { createStore } from '../api/persistedStore';
import { randomRecordId } from '../api/recordId';
import { logPlatform } from './platformAudit';
import { PLATFORM_REVIEWER } from './operators';

export type TicketStatus = 'open' | 'in_progress' | 'resolved';
export const TICKET_STATUS = { open: 'Open', in_progress: 'In progress', resolved: 'Resolved' } as const;
export const SUPPORT_TOPICS = ['Access', 'Plans and billing', 'Academics', 'Technical issue', 'Other'];

export interface SupportTicket {
  id: string;
  orgId: string;
  instId?: string;
  ownerId: string;
  subject: string;
  topic: string;
  status: TicketStatus;
  messages: { at: string; by: string; text: string }[];
}

export const supportTickets = createStore<SupportTicket[]>('platform-support', () => []);

type NewTicket = Pick<SupportTicket, 'orgId' | 'instId' | 'ownerId' | 'subject' | 'topic'>;
export function openSupportTicket(input: NewTicket, message: string, actor: string) {
  if (!input.subject.trim() || !SUPPORT_TOPICS.includes(input.topic) || !message.trim()) return 'Enter a subject, topic and message.';
  const ticket: SupportTicket = { ...input, subject: input.subject.trim(), id: randomRecordId(), status: 'open',
    messages: [{ at: new Date().toISOString(), by: actor, text: message.trim() }] };
  supportTickets.set((previous) => [ticket, ...previous]);
  logPlatform('Support', ticket.subject, 'Request opened', undefined, actor);
  return null;
}

export function answerSupportTicket(id: string, message: string, status: TicketStatus, actor: { id: string; name: string }) {
  const ticket = supportTickets.get().find((item) => item.id === id);
  if (!ticket || (actor.id !== PLATFORM_REVIEWER.id && ticket.ownerId !== actor.id)) return 'This request is unavailable.';
  if (actor.id !== PLATFORM_REVIEWER.id && (ticket.status === 'resolved' || status !== ticket.status)) return 'Only AURVED can change the request status.';
  if (!message.trim() && status === ticket.status) return 'Enter a reply or change the status.';
  const text = message.trim() || `Status updated to ${TICKET_STATUS[status].toLowerCase()}.`;
  supportTickets.set((previous) => previous.map((item) => item.id === id ? {
    ...item, status, messages: [...item.messages, { at: new Date().toISOString(), by: actor.name, text }],
  } : item));
  logPlatform('Support', ticket.subject, status === ticket.status ? 'Reply added' : TICKET_STATUS[status], undefined, actor.name);
  return null;
}
