import { useState } from 'react';
import { useStore } from '../../../../../core/api/persistedStore';
import { usePortal } from '../../../../../core/context/portalContext';
import { answerSupportTicket, openSupportTicket, SUPPORT_TOPICS, supportTickets, TICKET_STATUS } from '../../../../../core/platform/support';
import { StatusBadge } from '../../../../../shared/ui/Badge';
import Button from '../../../../../shared/ui/Button';
import { Alert } from '../../../../../shared/ui/Feedback';
import { SelectField, TextareaField, TextField } from '../../../../../shared/ui/Field';
import { Card } from '../../../../../shared/ui/Layout';

export default function SupportCard() {
  const { org, inst, persona } = usePortal();
  const tickets = useStore(supportTickets).filter((item) => item.ownerId === persona.id && item.orgId === org.id && item.instId === inst?.id);
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [message, setMessage] = useState('');
  const [reply, setReply] = useState('');
  const [selected, setSelected] = useState('');
  const [error, setError] = useState<string | null>(null);
  const ticket = tickets.find((item) => item.id === selected);
  const send = () => {
    const problem = openSupportTicket({ orgId: org.id, instId: inst?.id, ownerId: persona.id, topic, subject }, message, persona.name);
    setError(problem);
    if (!problem) { setSubject(''); setTopic(''); setMessage(''); }
  };

  return (
    <Card title="AURVED support" className="lg:col-span-2">
      {error && <Alert tone="danger" className="mb-3">{error}</Alert>}
      <form className="mb-5 grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); send(); }}>
        <TextField label="Subject" value={subject} onChange={setSubject} required />
        <SelectField label="Topic" value={topic} onChange={setTopic} placeholder="Choose topic" options={SUPPORT_TOPICS.map((value) => ({ value, label: value }))} required />
        <TextareaField className="sm:col-span-2" label="What do you need help with?" rows={3} value={message} onChange={setMessage} required />
        <div><Button variant="primary" type="submit">Send support request</Button></div>
      </form>
      <SelectField label="Your support requests" value={selected} onChange={(id) => { setSelected(id); setReply(''); setError(null); }}
        placeholder={tickets.length ? 'Choose a request' : 'No requests yet'} options={tickets.map((item) => ({ value: item.id, label: item.subject }))} />
      {ticket && <div className="mt-4 space-y-3">
        <StatusBadge status={ticket.status} label={TICKET_STATUS[ticket.status]} />
        <ul className="divide-y divide-warm-200">
          {ticket.messages.map((entry, index) => <li className="py-2 text-sm" key={index}>
            <strong>{entry.by}</strong><p className="whitespace-pre-wrap">{entry.text}</p>
          </li>)}
        </ul>
        {ticket.status !== 'resolved' && <form className="space-y-2" onSubmit={(event) => {
          event.preventDefault();
          const problem = answerSupportTicket(ticket.id, reply, ticket.status, { id: persona.id, name: persona.name });
          setError(problem);
          if (!problem) setReply('');
        }}>
          <TextareaField label="Reply to support" value={reply} onChange={setReply} rows={2} />
          <Button type="submit">Send reply</Button>
        </form>}
      </div>}
    </Card>
  );
}
