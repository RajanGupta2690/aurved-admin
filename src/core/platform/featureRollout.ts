export const PLATFORM_CONFIG_KEY = '@aurved-platform';

export type ReleaseStatus = 'live' | 'beta' | 'hidden' | 'retired';
export interface FeatureRelease {
  status: ReleaseStatus;
  targets: string[];
  reason: string;
  at: string;
}
