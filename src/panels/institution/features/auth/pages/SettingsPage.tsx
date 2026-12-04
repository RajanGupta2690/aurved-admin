/**
 * Settings Page
 * Tabbed interface for account, institution, notifications, and security settings
 */

import { useState, useEffect } from 'react';
import { Loader, Eye, EyeOff } from 'lucide-react';
import { useForm } from '../../../../../hooks/useForm';
import { changePasswordSchema, settingsSchema, type ChangePasswordFormData, type SettingsFormData } from '../../../../../schemas/auth';
import { useAuthContext } from '../../../../../hooks/useAuth';
import { FormInput } from '../../../../../shared/ui/FormInput';
import { FormCheckbox } from '../../../../../shared/ui/FormCheckbox';
import { FormSelect } from '../../../../../shared/ui/FormSelect';
import { PasswordStrengthIndicator } from '../../../../../shared/ui/PasswordStrengthIndicator';
import { strings } from '../../../../../strings/en';

type SettingsTab = 'account' | 'institution' | 'notifications' | 'security';

export default function SettingsPage() {
  const { user, settings, isLoading, fetchSettings, updateSettings, changePassword } = useAuthContext();
  const [activeTab, setActiveTab] = useState<SettingsTab>('account');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Forms
  const passwordForm = useForm({ schema: changePasswordSchema });
  const settingsForm = useForm({ schema: settingsSchema });

  useEffect(() => {
    if (!settings) {
      fetchSettings();
    } else {
      settingsForm.reset(settings);
    }
  }, [settings]);

  const handlePasswordSubmit = async (data: ChangePasswordFormData) => {
    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      await changePassword(data.oldPassword, data.newPassword);
      passwordForm.reset();
      setSubmitSuccess('Password changed successfully');
      setTimeout(() => setSubmitSuccess(null), 3000);
    } catch (error: any) {
      setSubmitError(error.message || 'Failed to change password');
    }
  };

  const handleSettingsSubmit = async (data: SettingsFormData) => {
    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      await updateSettings(data);
      setSubmitSuccess('Settings saved successfully');
      setTimeout(() => setSubmitSuccess(null), 3000);
    } catch (error: any) {
      setSubmitError(error.message || 'Failed to save settings');
    }
  };

  const tabs: Array<{ id: SettingsTab; label: string }> = [
    { id: 'account', label: 'Account' },
    { id: 'institution', label: 'Institution' },
    { id: 'notifications', label: 'Notifications' },
    { id: 'security', label: 'Security' },
  ];

  if (isLoading && !settings) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-app">
        <div className="text-center">
          <Loader className="w-8 h-8 animate-spin text-primary-500 mx-auto mb-4" />
          <p className="text-charcoal-600">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-app p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-charcoal-900 mb-2">Settings</h1>
          <p className="text-charcoal-600">Manage your account and preferences</p>
        </div>

        {/* Tabs */}
        <div className="mb-8">
          <div className="flex border-b-2 border-charcoal-200 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-6 py-3 font-medium text-sm border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-charcoal-600 hover:text-charcoal-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Success message */}
        {submitSuccess && (
          <div className="mb-6 p-4 bg-success-50 border border-success-200 rounded-lg flex items-start animate-fade-in">
            <span className="text-success-600 mr-3 flex-shrink-0 mt-0.5">✓</span>
            <p className="text-sm text-success-700">{submitSuccess}</p>
          </div>
        )}

        {/* Error message */}
        {submitError && (
          <div className="mb-6 p-4 bg-danger-50 border border-danger-200 rounded-lg flex items-start">
            <span className="text-danger-600 mr-3 flex-shrink-0 mt-0.5">⚠</span>
            <p className="text-sm text-danger-700">{submitError}</p>
          </div>
        )}

        {/* Account Settings */}
        {activeTab === 'account' && user && (
          <div className="bg-white rounded-lg shadow-card p-6 md:p-8">
            <h2 className="text-xl font-bold text-charcoal-900 mb-6">Account Settings</h2>

            <form onSubmit={passwordForm.handleSubmit(handlePasswordSubmit) as any} className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-charcoal-900 mb-4">Change Password</h3>

                <div className="space-y-5">
                  <FormInput
                    label="Current password"
                    placeholder="••••••••"
                    type={showPassword ? 'text' : 'password'}
                    {...passwordForm.register('oldPassword')}
                    error={passwordForm.formState.errors.oldPassword?.message}
                    required
                    endAdornment={
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="text-charcoal-500 hover:text-charcoal-700 transition-colors p-1"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    }
                  />

                  <FormInput
                    label="New password"
                    placeholder="••••••••"
                    type={showNewPassword ? 'text' : 'password'}
                    {...passwordForm.register('newPassword')}
                    error={passwordForm.formState.errors.newPassword?.message}
                    required
                    endAdornment={
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="text-charcoal-500 hover:text-charcoal-700 transition-colors p-1"
                        aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                      >
                        {showNewPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    }
                  />

                  {passwordForm.watch('newPassword') && (
                    <PasswordStrengthIndicator password={passwordForm.watch('newPassword')} />
                  )}

                  <FormInput
                    label="Confirm new password"
                    placeholder="••••••••"
                    type={showConfirmPassword ? 'text' : 'password'}
                    {...passwordForm.register('confirmPassword')}
                    error={passwordForm.formState.errors.confirmPassword?.message}
                    required
                    endAdornment={
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="text-charcoal-500 hover:text-charcoal-700 transition-colors p-1"
                        aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                      >
                        {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    }
                  />
                </div>

                <button
                  type="submit"
                  disabled={passwordForm.formState.isSubmitting}
                  className="mt-6 py-3 px-6 bg-primary-500 text-white rounded-lg font-medium hover:bg-primary-600 disabled:bg-charcoal-300 disabled:cursor-not-allowed flex items-center min-h-[44px]"
                >
                  {passwordForm.formState.isSubmitting ? (
                    <>
                      <Loader size={18} className="mr-2 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    'Update password'
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Institution Settings */}
        {activeTab === 'institution' && settings && (
          <div className="bg-white rounded-lg shadow-card p-6 md:p-8">
            <h2 className="text-xl font-bold text-charcoal-900 mb-6">Institution Settings</h2>

            <form onSubmit={settingsForm.handleSubmit(handleSettingsSubmit)  as any}>
              <div className="space-y-6">
                <FormCheckbox
                  label="Auto sync institution data"
                  hint="Automatically sync data with your institution records"
                  {...settingsForm.register('institution.autoSync')}
                />

                <FormSelect
                  label="Report frequency"
                  {...settingsForm.register('institution.reportFrequency')}
                  options={[
                    { value: 'daily', label: 'Daily' },
                    { value: 'weekly', label: 'Weekly' },
                    { value: 'monthly', label: 'Monthly' },
                  ]}
                />
              </div>

              <button
                type="submit"
                disabled={settingsForm.formState.isSubmitting}
                className="mt-6 py-3 px-6 bg-primary-500 text-white rounded-lg font-medium hover:bg-primary-600 disabled:bg-charcoal-300 disabled:cursor-not-allowed flex items-center min-h-[44px]"
              >
                {settingsForm.formState.isSubmitting ? (
                  <>
                    <Loader size={18} className="mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  strings.common.save
                )}
              </button>
            </form>
          </div>
        )}

        {/* Notifications Settings */}
        {activeTab === 'notifications' && settings && (
          <div className="bg-white rounded-lg shadow-card p-6 md:p-8">
            <h2 className="text-xl font-bold text-charcoal-900 mb-6">Notification Preferences</h2>

            <form onSubmit={settingsForm.handleSubmit(handleSettingsSubmit)  as any}>
              <div className="space-y-6">
                <div>
                  <h3 className="font-semibold text-charcoal-900 mb-4">Communication</h3>
                  <div className="space-y-4">
                    <FormCheckbox
                      label="Email notifications"
                      hint="Receive notifications via email"
                      {...settingsForm.register('account.notifyEmail')}
                    />
                    <FormCheckbox
                      label="Phone notifications"
                      hint="Receive notifications via SMS"
                      {...settingsForm.register('account.notifyPhone')}
                    />
                  </div>
                </div>

                <div className="border-t pt-6">
                  <h3 className="font-semibold text-charcoal-900 mb-4">Events</h3>
                  <div className="space-y-4">
                    <FormCheckbox
                      label="Class updates"
                      hint="Get notified about class changes and announcements"
                      {...settingsForm.register('notifications.classUpdates')}
                    />
                    <FormCheckbox
                      label="Marks posted"
                      hint="Get notified when marks are released"
                      {...settingsForm.register('notifications.marksPosted')}
                    />
                    <FormCheckbox
                      label="Staff messages"
                      hint="Get notified about messages from staff"
                      {...settingsForm.register('notifications.staffMessages')}
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={settingsForm.formState.isSubmitting}
                className="mt-6 py-3 px-6 bg-primary-500 text-white rounded-lg font-medium hover:bg-primary-600 disabled:bg-charcoal-300 disabled:cursor-not-allowed flex items-center min-h-[44px]"
              >
                {settingsForm.formState.isSubmitting ? (
                  <>
                    <Loader size={18} className="mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  strings.common.save
                )}
              </button>
            </form>
          </div>
        )}

        {/* Security Settings */}
        {activeTab === 'security' && settings && (
          <div className="bg-white rounded-lg shadow-card p-6 md:p-8">
            <h2 className="text-xl font-bold text-charcoal-900 mb-6">Security Settings</h2>

            <form onSubmit={settingsForm.handleSubmit(handleSettingsSubmit)  as any}>
              <div className="space-y-6">
                <FormCheckbox
                  label="Two-factor authentication"
                  hint="Add an extra layer of security to your account"
                  {...settingsForm.register('security.twoFactor')}
                />

                <div>
                  <label className="block text-sm font-medium text-charcoal-800 mb-2">
                    Session timeout (minutes)
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="480"
                    {...settingsForm.register('security.sessionTimeout', { valueAsNumber: true })}
                    className="w-full px-4 py-2.5 rounded-lg border-2 border-charcoal-200 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20"
                  />
                  <p className="text-xs text-charcoal-500 mt-1">
                    Session will expire after this period of inactivity
                  </p>
                </div>
              </div>

              <button
                type="submit"
                disabled={settingsForm.formState.isSubmitting}
                className="mt-6 py-3 px-6 bg-primary-500 text-white rounded-lg font-medium hover:bg-primary-600 disabled:bg-charcoal-300 disabled:cursor-not-allowed flex items-center min-h-[44px]"
              >
                {settingsForm.formState.isSubmitting ? (
                  <>
                    <Loader size={18} className="mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  strings.common.save
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
