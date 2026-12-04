// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { snapshot } from '../api/worldStore';
import { effectiveConfig, organizationFeatureConfig } from '../features/effective';
import { explainFeature, resolveFeature } from '../features/resolve';
import { revertConfig, saveRole, setLocalFeature, setRoleArchived } from '../org/accessOps';
import { createDelegation, endDelegation, exitStaff, setStaffGrants, setStaffOrganizationRoles, setStaffRoles } from '../staff/ops';
import { evaluate } from './engine';

const now = '2026-11-27T09:00:00Z';
const administrator = { id: 'p-sunrise-admin', name: 'School administrator' };
const featureKey = 'students.directory';

describe('customer feature availability', () => {
  it('applies an AURVED hide before grants, policy and dependencies', () => {
    const config = { entitlements: ['*'], policy: { [featureKey]: 'mandatory' as const }, local: {}, platformHidden: [featureKey] };
    expect(resolveFeature(config, 'school', featureKey).reason).toBe('hidden_by_platform');
    expect(explainFeature(config, 'school', featureKey).resolution.reason).toBe('hidden_by_platform');
    expect(resolveFeature(config, 'school', 'students.profile').reason).toBe('dependency_missing');
  });

  it('applies organization hides to governed institutions and keeps affiliated ones independent', () => {
    const state = snapshot();
    const institutions = state.orgs.institutions;
    const governed = institutions.find((inst) => inst.id === 'inst-mer-sci')!;
    const affiliated = institutions.find((inst) => inst.id === 'inst-mer-eng')!;
    const configs = { [governed.orgId]: { entitlements: ['*'], local: {}, policy: {}, platformHidden: ['home.*'] } };
    expect(resolveFeature(organizationFeatureConfig(configs, governed.orgId), null, 'home.overview').reason).toBe('hidden_by_platform');
    expect(resolveFeature(effectiveConfig(configs, state.orgs.organizations, governed), governed.profile, 'home.overview').reason).toBe('hidden_by_platform');
    expect(resolveFeature(effectiveConfig(configs, state.orgs.organizations, affiliated), affiliated.profile, 'home.overview').available).toBe(true);
  });

  it('preserves AURVED controls when restoring an institution configuration', () => {
    const state = snapshot();
    const edited = setLocalFeature(state, 'inst-sunrise', featureKey, false, administrator, now);
    if (!edited.ok) throw new Error(edited.error);
    const updated = edited.snap;
    updated.features['inst-sunrise'] = { ...updated.features['inst-sunrise'], platformHidden: [featureKey], entitlements: ['home.*'] };
    const restored = revertConfig(updated, updated.world.configHistory[0].id, administrator, now, 'Restore the local setting');
    if (!restored.ok) throw new Error(restored.error);
    expect(restored.snap.features['inst-sunrise']).toMatchObject({ platformHidden: [featureKey], entitlements: ['home.*'], local: {} });
  });
});

describe('institution staff permissions', () => {
  it('refuses grants that the manager only holds in another institution', () => {
    const state = snapshot();
    const teacher = state.staff.members.find((member) => member.accountId === 'p-sunrise-teacher')!;
    const manager = {
      ...administrator,
      title: 'Staff manager',
      email: 'test@example.invalid',
      memberships: [
        { scope: { type: 'inst' as const, id: 'inst-sunrise' }, roleIds: [], grants: ['staff.access.edit'] },
        { scope: { type: 'inst' as const, id: 'inst-greenfield' }, roleIds: ['inst_admin'] },
      ],
    };
    const restricted = { ...state, access: { ...state.access, personas: state.access.personas.map((person) => person.id === manager.id ? manager : person) } };
    expect(setStaffGrants(restricted, teacher.id, ['finance.fees.view'], [], manager, now).ok).toBe(false);
    expect(setStaffRoles(restricted, teacher.id, ['accountant'], manager, now).ok).toBe(false);
    expect(setStaffGrants(state, teacher.id, ['finance.fees.view'], [], administrator, now).ok).toBe(true);
  });

  it('requires delegation authority and blocks unavailable or wildcard permissions', () => {
    const state = snapshot();
    const teacher = state.staff.members.find((member) => member.accountId === 'p-sunrise-teacher')!;
    const principal = state.staff.members.find((member) => member.accountId === 'p-sunrise-principal')!;
    const input = {
      instId: 'inst-sunrise', fromId: principal.id, toId: teacher.id, permissions: ['inbox.tasks.approve'],
      from: '2026-11-27', to: '2026-12-01', reason: 'Cover during leave',
    };
    const teacherActor = { id: teacher.accountId!, name: teacher.person.fullName };
    expect(createDelegation(state, input, teacherActor, now).ok).toBe(false);
    expect(createDelegation(state, { ...input, permissions: ['*'] }, administrator, now).ok).toBe(false);
    const delegated = createDelegation(state, input, administrator, now);
    if (!delegated.ok) throw new Error(delegated.error);
    const id = delegated.snap.staff.delegations.at(-1)!.id;
    expect(endDelegation(delegated.snap, id, teacherActor, now, 'Cover ended').ok).toBe(false);
    expect(endDelegation(delegated.snap, id, administrator, now, 'Cover ended').ok).toBe(true);
  });

  it('keeps a role created in one branch out of another branch', () => {
    const state = snapshot();
    const manager = { id: 'p-horizon-branch-b', name: 'Branch administrator' };
    const created = saveRole(state, {
      name: 'Branch registrar',
      description: '',
      level: 'inst',
      permissions: ['students.directory.view'],
      ownerOrgId: 'org-horizon',
      ownerInstId: 'inst-horizon-b',
    }, manager, now);
    if (!created.ok) throw new Error(created.error);
    expect(setRoleArchived(created.snap, created.roleId, true, { id: 'p-horizon-multi', name: 'Other branch administrator' }, now, 'No longer needed').ok).toBe(false);
    const person = {
      id: 'registrar',
      name: 'Registrar',
      title: '',
      email: 'test@example.invalid',
      memberships: ['inst-horizon-b', 'inst-horizon-c'].map((id) => ({ scope: { type: 'inst' as const, id }, roleIds: [created.roleId] })),
    };
    expect(evaluate(person, created.snap.access.roles, 'students.directory.view', { orgId: 'org-horizon', instId: 'inst-horizon-b' }).allowed).toBe(true);
    expect(evaluate(person, created.snap.access.roles, 'students.directory.view', { orgId: 'org-horizon', instId: 'inst-horizon-c' }).allowed).toBe(false);
  });

  it('allows organization roles for governed staff and revokes employment-linked access on exit', () => {
    const state = snapshot();
    const staff = state.staff.members.find((member) => member.accountId === 'p-horizon-multi' && member.instId === 'inst-horizon-a')!;
    const manager = { id: 'p-horizon-admin', name: 'Trust administrator' };
    const place = { orgId: 'org-horizon' };
    const branchAdmin = { id: 'p-horizon-branch-b', name: 'Branch administrator' };
    expect(setStaffOrganizationRoles(state, staff.id, ['org_admin'], branchAdmin, now).ok).toBe(false);
    const assigned = setStaffOrganizationRoles(state, staff.id, ['org_admin'], manager, now);
    if (!assigned.ok) throw new Error(assigned.error);
    const updated = assigned.snap.access.personas.find((person) => person.id === staff.accountId)!;
    expect(evaluate(updated, assigned.snap.access.roles, 'org.policies.configure', place).allowed).toBe(true);
    const left = exitStaff(assigned.snap, staff.id, { kind: 'resigned', date: '2026-11-27', reason: 'End of employment' }, manager, now);
    if (!left.ok) throw new Error(left.error);
    const former = left.snap.access.personas.find((person) => person.id === staff.accountId)!;
    expect(evaluate(former, left.snap.access.roles, 'org.policies.configure', place).allowed).toBe(false);
    expect(evaluate(former, left.snap.access.roles, 'staff.access.edit', { ...place, instId: 'inst-horizon-c' }).allowed).toBe(true);
  });

  it('does not grant an affiliated college employee access to the university through staff administration', () => {
    const state = snapshot();
    const staff = state.staff.members.find((member) => member.accountId === 'p-meridian-eng')!;
    expect(setStaffOrganizationRoles(state, staff.id, ['org_admin'], { id: 'p-meridian-admin', name: 'University administrator' }, now).ok).toBe(false);
  });
});
