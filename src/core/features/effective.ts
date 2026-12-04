import { PLATFORM_CONFIG_KEY } from '../platform/featureRollout';
import { isExternal } from '../org/rules';
import type { Institution, Organization } from '../org/types';
import type { FeatureConfig } from './resolve';

export const OPEN_CONFIG: FeatureConfig = { entitlements: ['*'], policy: {}, local: {} };

function rolloutDenials(configs: Record<string, FeatureConfig>, contextId: string, groupId?: string): string[] {
  return Object.entries(configs[PLATFORM_CONFIG_KEY]?.releases ?? {}).flatMap(([key, release]) =>
    release.status === 'hidden' || release.status === 'retired' || (release.status === 'beta' && !release.targets.includes(contextId) && (!groupId || !release.targets.includes(groupId))) ? [key] : []);
}

export function organizationFeatureConfig(configs: Record<string, FeatureConfig>, orgId: string): FeatureConfig {
  const stored = configs[orgId];
  return { ...OPEN_CONFIG, entitlements: stored?.entitlements ?? OPEN_CONFIG.entitlements,
    platformHidden: [...(stored?.platformHidden ?? []), ...rolloutDenials(configs, orgId)] };
}

/**
 * The configuration that really applies to an institution.
 * Policy of the organization (its default, then what it set for this institution) is added to the plan and the local switches.
 * An institution that runs independently is not bound by the organization policy.
 */
export function effectiveConfig(features: Record<string, FeatureConfig>, organizations: Organization[], inst: Institution): FeatureConfig {
  const stored = features[inst.id] ?? OPEN_CONFIG;
  const org = organizations.find((item) => item.id === inst.orgId);
  const governed = org && !org.implicit && !isExternal(inst) ? org : undefined;
  const own = { ...stored, platformHidden: [...(stored.platformHidden ?? []), ...rolloutDenials(features, inst.id, governed?.id)] };
  if (!governed) return own;
  const orgDefault = features[governed.id];
  // What the organization set for this institution wins over its own default for everyone.
  return {
    ...own,
    policy: { ...orgDefault?.policy, ...own.policy },
    platformHidden: [...(orgDefault?.platformHidden ?? []), ...(own.platformHidden ?? [])],
  };
}
