/**
 * Password Reset Page
 * Multi-step password reset: email → OTP verification → new password
 */

import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, Loader, ArrowRight, ArrowLeft } from 'lucide-react';
import { useForm } from '../../../../../hooks/useForm';
import {
  resetEmailSchema,
  otpSchema,
  resetPasswordSchema,
  type ResetEmailData,
  type OtpData,
  type ResetPasswordData,
} from '../../../../../schemas/auth';
import { authService } from '../../../../../services/authService';
import { FormInput } from '../../../../../shared/ui/FormInput';
import { PasswordStrengthIndicator } from '../../../../../shared/ui/PasswordStrengthIndicator';
import { strings } from '../../../../../strings/en';

type ResetStep = 'email' | 'otp' | 'password' | 'success';

export default function PasswordResetPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<ResetStep>('email');
  const [resetId, setResetId] = useState<string>('');
  const [userEmail, setUserEmail] = useState<string>('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [otpSent, setOtpSent] = useState(false);

  // Forms
  const emailForm = useForm({ schema: resetEmailSchema });
  const otpForm = useForm({ schema: otpSchema });
  const passwordForm = useForm({ schema: resetPasswordSchema });

  const handleEmailSubmit = async (data: ResetEmailData) => {
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const { resetId: newResetId } = await authService.requestPasswordReset(data.email);
      setResetId(newResetId);
      setUserEmail(data.email);
      setOtpSent(true);
      setStep('otp');
    } catch (error: any) {
      setSubmitError(error.message || 'Failed to send reset email');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOtpSubmit = async (data: OtpData) => {
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      await authService.verifyOTP(resetId, data.otp);
      setStep('password');
    } catch (error: any) {
      setSubmitError(error.message || 'Invalid OTP');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePasswordSubmit = async (data: ResetPasswordData) => {
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      await authService.resetPassword(resetId, data.newPassword);
      setStep('success');
    } catch (error: any) {
      setSubmitError(error.message || 'Failed to reset password');
    } finally {
      setIsSubmitting(false);
    }
  };

  const goBack = () => {
    setSubmitError(null);
    if (step === 'otp') {
      setStep('email');
      setOtpSent(false);
    } else if (step === 'password') {
      setStep('otp');
    }
  };

  const handleSuccess = () => {
    navigate('/auth/login');
  };

  if (step === 'success') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-app px-4 py-8">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-lg shadow-card p-8 text-center">
            <div className="mb-6 inline-flex items-center justify-center w-16 h-16 bg-success-100 rounded-full">
              <svg className="w-8 h-8 text-success-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>

            <h2 className="text-2xl font-bold text-charcoal-900 mb-2">Password reset successful!</h2>
            <p className="text-charcoal-600 mb-6">Your password has been successfully updated. You can now sign in with your new password.</p>

            <button
              onClick={handleSuccess}
              className="w-full py-3 px-4 bg-primary-500 text-white rounded-lg font-medium hover:bg-primary-600 transition-all min-h-[44px]"
            >
              Back to login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-app px-4 py-8">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-charcoal-900 mb-2">Reset your password</h1>
          <p className="text-charcoal-600">Follow the steps to create a new password</p>
        </div>

        {/* Form */}
        <div className="bg-white rounded-lg shadow-card p-6 md:p-8">
          {/* Error message */}
          {submitError && (
            <div className="mb-6 p-4 bg-danger-50 border border-danger-200 rounded-lg flex items-start">
              <span className="text-danger-600 mr-3 flex-shrink-0 mt-0.5">⚠</span>
              <p className="text-sm text-danger-700">{submitError}</p>
            </div>
          )}

          {/* Step 1: Email */}
          {step === 'email' && (
            <form onSubmit={emailForm.handleSubmit(handleEmailSubmit) as any}>
              <p className="text-charcoal-600 mb-6">
                Enter the email address associated with your account. We'll send you an OTP to reset your password.
              </p>

              <div className="mb-6">
                <FormInput
                  label={strings.common.email}
                  placeholder="john@example.com"
                  type="email"
                  {...emailForm.register('email')}
                  error={emailForm.formState.errors.email?.message}
                  required
                  autoComplete="email"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-4 bg-primary-500 text-white rounded-lg font-medium hover:bg-primary-600 disabled:bg-charcoal-300 disabled:cursor-not-allowed flex items-center justify-center min-h-[44px]"
                aria-busy={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader size={18} className="mr-2 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    {strings.common.continue}
                    <ArrowRight size={18} className="ml-2" />
                  </>
                )}
              </button>

              <div className="mt-6 text-center">
                <p className="text-charcoal-600 text-sm">
                  Remember your password?{' '}
                  <Link
                    to="/auth/login"
                    className="text-primary-600 hover:text-primary-700 transition-colors font-medium"
                  >
                    Sign in
                  </Link>
                </p>
              </div>
            </form>
          )}

          {/* Step 2: OTP */}
          {step === 'otp' && (
            <form onSubmit={otpForm.handleSubmit(handleOtpSubmit) as any}>
              <p className="text-charcoal-600 mb-6">
                We've sent a 6-digit OTP to <strong>{userEmail}</strong>. Enter it below to verify your identity.
              </p>

              <div className="mb-6">
                <FormInput
                  label="One-Time Password"
                  placeholder="000000"
                  inputMode="numeric"
                  maxLength={6}
                  {...otpForm.register('otp')}
                  error={otpForm.formState.errors.otp?.message}
                  required
                  hint="Enter the 6-digit code sent to your email"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-4 bg-primary-500 text-white rounded-lg font-medium hover:bg-primary-600 disabled:bg-charcoal-300 disabled:cursor-not-allowed flex items-center justify-center min-h-[44px]"
                aria-busy={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader size={18} className="mr-2 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    {strings.common.continue}
                    <ArrowRight size={18} className="ml-2" />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={goBack}
                className="w-full mt-3 py-3 px-4 border-2 border-charcoal-200 text-charcoal-700 rounded-lg font-medium hover:bg-charcoal-50 transition-all min-h-[44px]"
              >
                <ArrowLeft size={18} className="inline mr-2" />
                Back
              </button>
            </form>
          )}

          {/* Step 3: New Password */}
          {step === 'password' && (
            <form onSubmit={passwordForm.handleSubmit(handlePasswordSubmit) as any}>
              <p className="text-charcoal-600 mb-6">Create a strong password for your account.</p>

              <div className="mb-5">
                <FormInput
                  label="New password"
                  placeholder="••••••••"
                  type={showPassword ? 'text' : 'password'}
                  {...passwordForm.register('newPassword')}
                  error={passwordForm.formState.errors.newPassword?.message}
                  required
                  autoComplete="new-password"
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
              </div>

              {passwordForm.watch('newPassword') && (
                <div className="mb-5">
                  <PasswordStrengthIndicator password={passwordForm.watch('newPassword')} />
                </div>
              )}

              <div className="mb-6">
                <FormInput
                  label="Confirm password"
                  placeholder="••••••••"
                  type={showConfirmPassword ? 'text' : 'password'}
                  {...passwordForm.register('confirmPassword')}
                  error={passwordForm.formState.errors.confirmPassword?.message}
                  required
                  autoComplete="new-password"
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

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={goBack}
                  className="flex-1 py-3 px-4 border-2 border-charcoal-200 text-charcoal-700 rounded-lg font-medium hover:bg-charcoal-50 transition-all min-h-[44px]"
                >
                  <ArrowLeft size={18} className="inline mr-2" />
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 py-3 px-4 bg-primary-500 text-white rounded-lg font-medium hover:bg-primary-600 disabled:bg-charcoal-300 disabled:cursor-not-allowed flex items-center justify-center min-h-[44px]"
                  aria-busy={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader size={18} className="mr-2 animate-spin" />
                      Resetting...
                    </>
                  ) : (
                    'Reset password'
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
