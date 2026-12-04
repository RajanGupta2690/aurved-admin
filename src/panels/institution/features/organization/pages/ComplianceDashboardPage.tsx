import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { usePortal } from '../../../../../core/context/portalContext';
import { formatDate } from '../../../../../core/i18n/format';
import { isExternal } from '../../../../../core/org/rules';
import {
  alertSeverities, complianceAlerts, consentCategories, consentReviews, consentStates, retentionCategories, retentionPolicies,
} from '../../../../../data/collections/groupCompliance';
import PageContainer from '../../../../../shared/layout/PageContainer';
import { Badge } from '../../../../../shared/ui/Badge';
import Button from '../../../../../shared/ui/Button';
import DataTable from '../../../../../shared/ui/DataTable';
import type { Column } from '../../../../../shared/ui/DataTable';
import { SelectField, TextField } from '../../../../../shared/ui/Field';
import { Alert, EmptyState } from '../../../../../shared/ui/Feedback';
import { Card, PageHeader, TabPanel, Tabs } from '../../../../../shared/ui/Layout';
import { useRows } from '../../records/hooks';
import { openRecordPreview } from '../../records/printRecord';

type AlertRow = { id: string; title: string; institution: string; severity: string; status: string; due: string };
const label = (options: { value: string; label: string }[], value: unknown) => options.find((item) => item.value === value)?.label ?? String(value ?? '');

export default function ComplianceDashboardPage() {
  const { can, org, institutions, path } = usePortal();
  const allConsents = useRows(consentReviews, org.id);
  const allPolicies = useRows(retentionPolicies, org.id);
  const allAlerts = useRows(complianceAlerts, org.id);
  const [tab, setTab] = useState('consents');
  const [params, setParams] = useSearchParams();
  const [severity, setSeverity] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [error, setError] = useState('');
  const [today] = useState(() => new Date().toISOString().slice(0, 10));

  const readable = (key: string) => can(`groupcompliance.${key}.view`).allowed;
  const branches = institutions.filter((item) => item.orgId === org.id && item.status !== 'archived' && !isExternal(item));
  const branch = branches.find((item) => item.id === params.get('institution'))?.id ?? '';
  const name = (id: unknown) => branches.find((item) => item.id === id)?.shortName ?? 'Unavailable institution';
  const match = (id: unknown) => (branch === '' || id === branch) && branches.some((item) => item.id === id);
  const consents = readable(consentReviews.key) ? allConsents.filter((row) => match(row.data.institution)) : [];
  const policies = readable(retentionPolicies.key) ? allPolicies.filter((row) => match(row.data.institution)) : [];
  const recordedAlerts: AlertRow[] = readable(complianceAlerts.key) ? allAlerts.filter((row) => match(row.data.institution)).map((row) => ({
    id: row.id, title: String(row.data.title), institution: name(row.data.institution), severity: String(row.data.severity),
    status: row.status ?? 'open', due: String(row.data.due ?? ''),
  })) : [];
  const reviewAlerts: AlertRow[] = readable(complianceAlerts.key) ? consents.filter((row) => row.data.due && String(row.data.due) < today).map((row) => ({
    id: row.id, title: `${label(consentCategories, row.data.category)} consent review overdue`, institution: name(row.data.institution),
    severity: 'warning', status: 'open', due: String(row.data.due),
  })) : [];
  const alerts = [...recordedAlerts, ...reviewAlerts];
  const coverage = (values: typeof consents) => {
    const total = values.reduce((n, row) => n + Number(row.data.count), 0);
    const obtained = values.filter((row) => row.data.outcome === 'obtained').reduce((n, row) => n + Number(row.data.count), 0);
    return total ? `${Math.round(100 * obtained / total)}% of reviewed records marked obtained` : 'No records reviewed';
  };
  const register = (key: string, title: string) => <Link className="btn-secondary" to={path(`groupcompliance/${key}`)}>{title}</Link>;
  const report = () => {
    const inRange = (date: string) => (!from || date >= from) && (!to || date <= to);
    const datedConsents = consents.filter((row) => inRange(String(row.data.reviewed)));
    const datedPolicies = policies.filter((row) => inRange(String(row.data.reviewed)));
    const datedAlerts = allAlerts.filter((row) => match(row.data.institution) && inRange(row.createdAt.slice(0, 10)));
    const fields = [
      { label: 'Scope', value: branch ? name(branch) : 'All governed institutions' },
      { label: 'Date range', value: `${from || 'Earliest'} to ${to || 'Latest'}` },
      { label: 'Generated', value: today },
      ...(readable(consentReviews.key) ? [{ label: 'Consent coverage', value: coverage(datedConsents) }, ...datedConsents.map((row) => ({
        label: `${name(row.data.institution)} · ${label(consentCategories, row.data.category)}`,
        value: `${label(consentStates, row.data.outcome)} · ${row.data.count} records reviewed on ${formatDate(String(row.data.reviewed))}`,
      }))] : []),
      ...(readable(retentionPolicies.key) ? datedPolicies.map((row) => ({
        label: `${name(row.data.institution)} · ${label(retentionCategories, row.data.category)}`,
        value: `${row.data.days} days · ${row.data.basis}`,
      })) : []),
      ...(readable(complianceAlerts.key) ? datedAlerts.map((row) => ({
        label: `${name(row.data.institution)} · ${label(alertSeverities, row.data.severity)}`,
        value: `${row.data.title} · ${row.status === 'resolved' ? 'Resolved' : 'Open'}`,
      })) : []),
    ];
    setError(openRecordPreview({ institution: org.name, type: 'Compliance review report', fields }) ? '' : 'Allow pop-ups to open the print preview.');
  };
  const policyColumns: Column<(typeof policies)[number]>[] = [
    { key: 'institution', header: 'Institution', sortable: true, accessor: (row) => name(row.data.institution) },
    { key: 'category', header: 'Data category', accessor: (row) => label(retentionCategories, row.data.category) },
    { key: 'days', header: 'Retention days', sortable: true, accessor: (row) => Number(row.data.days) },
    { key: 'reviewed', header: 'Reviewed on', sortable: true, accessor: (row) => String(row.data.reviewed), cell: (row) => formatDate(String(row.data.reviewed)) },
    { key: 'basis', header: 'Policy reference or basis', accessor: (row) => String(row.data.basis) },
  ];
  const alertColumns: Column<AlertRow>[] = [
    { key: 'title', header: 'Issue', accessor: (row) => row.title },
    { key: 'institution', header: 'Institution', sortable: true, accessor: (row) => row.institution },
    { key: 'severity', header: 'Severity', cell: (row) => <Badge tone={row.severity === 'critical' ? 'danger' : row.severity === 'warning' ? 'warning' : 'info'}>{label(alertSeverities, row.severity)}</Badge> },
    { key: 'status', header: 'Status', cell: (row) => <Badge tone={row.status === 'resolved' ? 'success' : 'neutral'}>{row.status === 'resolved' ? 'Resolved' : 'Open'}</Badge> },
    { key: 'due', header: 'Due on', sortable: true, accessor: (row) => row.due, cell: (row) => formatDate(row.due) },
  ];
  return (
    <PageContainer>
      <PageHeader title="Compliance dashboard" description={org.name} breadcrumbs={[{ label: org.name, to: path() }, { label: 'Compliance' }]} />
      <div className="mb-4 max-w-sm">
        <SelectField label="Institution" placeholder="All governed institutions" value={branch} onChange={(id) => setParams(id ? { institution: id } : {}, { replace: true })} options={branches.map((item) => ({ value: item.id, label: item.shortName }))} />
      </div>
      <Tabs label="Compliance views" value={tab} onChange={setTab} items={[
        { id: 'consents', label: 'Consent reviews' }, { id: 'policies', label: 'Retention policies' }, { id: 'alerts', label: 'Alerts' }, { id: 'report', label: 'Report' },
      ]} />
      <TabPanel id="consents" value={tab}>
        {readable(consentReviews.key) ? <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium text-charcoal-800">{coverage(consents)}</p>
            {register(consentReviews.key, 'Open consent register')}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {consentCategories.map((category) => {
              const reviews = consents.filter((row) => row.data.category === category.value);
              return <Card key={category.value} title={category.label}>
                {reviews.length ? <ul className="space-y-3 text-sm">{reviews.map((row) => (
                  <li key={row.id} className="flex flex-wrap items-center justify-between gap-2">
                    <div><p className="font-medium">{name(row.data.institution)}</p><p>{String(row.data.count)} reviewed on {formatDate(String(row.data.reviewed))}</p></div>
                    <Badge tone={row.data.outcome === 'obtained' ? 'success' : row.data.outcome === 'pending' ? 'warning' : 'danger'}>{label(consentStates, row.data.outcome)}</Badge>
                  </li>
                ))}</ul> : <p className="text-sm text-charcoal-600">No consent reviews recorded.</p>}
              </Card>;
            })}
          </div>
        </> : <EmptyState title="Consent reviews are restricted" />}
      </TabPanel>
      <TabPanel id="policies" value={tab}>
        {readable(retentionPolicies.key) ? <DataTable caption="Retention schedules" rows={policies} columns={policyColumns} rowKey={(row) => row.id}
          toolbarExtra={register(retentionPolicies.key, 'Open retention register')} emptyTitle="No retention policies recorded" /> : <EmptyState title="Retention schedules are restricted" />}
      </TabPanel>
      <TabPanel id="alerts" value={tab}>
        {readable(complianceAlerts.key) ? <DataTable caption="Compliance issues" rows={alerts.filter((row) => (!severity || row.severity === severity) && (!status || row.status === status))}
          columns={alertColumns} rowKey={(row) => row.id} toolbarExtra={register(complianceAlerts.key, 'Open alert register')}
          filters={<div className="flex flex-wrap gap-3">
            <SelectField label="Severity" placeholder="All severities" value={severity} onChange={setSeverity} options={alertSeverities} />
            <SelectField label="Status" placeholder="All statuses" value={status} onChange={setStatus} options={[{ value: 'open', label: 'Open' }, { value: 'resolved', label: 'Resolved' }]} />
          </div>} emptyTitle="No compliance alerts match" /> : <EmptyState title="Compliance alerts are restricted" />}
      </TabPanel>
      <TabPanel id="report" value={tab}>
        <Card title="Compliance review report" className="space-y-4">
          <p className="text-sm text-charcoal-600">Include current reviews and policies by review date, and recorded alerts by creation date. Save the report as PDF from the print dialog.</p>
          <div className="flex flex-wrap gap-3">
            <TextField label="From date" type="date" value={from} onChange={setFrom} max={to || undefined} />
            <TextField label="To date" type="date" value={to} onChange={setTo} min={from || undefined} />
          </div>
          {error && <Alert tone="danger">{error}</Alert>}
          <Button onClick={report} disabled={!can('org.compliance.export').allowed || Boolean(from && to && from > to)}>Print report</Button>
        </Card>
      </TabPanel>
    </PageContainer>
  );
}
