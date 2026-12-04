/**
 * Signup Page
 * Multi-step signup form: email → password → institution → role
 */

import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, Loader, ArrowRight, ArrowLeft } from 'lucide-react';
import { useForm } from '../../../../../hooks/useForm';
import {
  signupEmailSchema,
  signupPasswordSchema,
  signupInstitutionSchema,
  signupRoleSchema,
  type SignupEmailData,
  type SignupPasswordData,
  type SignupInstitutionData,
  type SignupRoleData,
} from '../../../../../schemas/auth';
import { authService } from '../../../../../services/authService';
import { FormInput } from '../../../../../shared/ui/FormInput';
import { FormSelect } from '../../../../../shared/ui/FormSelect';
import { PasswordStrengthIndicator } from '../../../../../shared/ui/PasswordStrengthIndicator';
import { strings } from '../../../../../strings/en';

type SignupStep = 'email' | 'password' | 'institution' | 'role';

interface SignupState {
  email: string;
  password: string;
  institution: string;
  role: 'teacher' | 'admin' | 'principal';
}

export default function SignupPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<SignupStep>('email');
  const [isSuccess, setIsSuccess] = useState(false);
  const [signupData, setSignupData] = useState<SignupState>({
    email: '',
    password: '',
    institution: '',
    role: 'teacher',
  });
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Email step
  const emailForm = useForm({ schema: signupEmailSchema });
  // Password step
  const passwordForm = useForm({ schema: signupPasswordSchema });
  // Institution step
  const institutionForm = useForm({ schema: signupInstitutionSchema });
  // Role step
  const roleForm = useForm({ schema: signupRoleSchema });

  const handleEmailNext = async (data: SignupEmailData) => {
    setSignupData((prev) => ({ ...prev, email: data.email }));
    setStep('password');
    setSubmitError(null);
  };

  const handlePasswordNext = async (data: SignupPasswordData) => {
    setSignupData((prev) => ({ ...prev, password: data.password }));
    setStep('institution');
    setSubmitError(null);
  };

  const handleInstitutionNext = async (data: SignupInstitutionData) => {
    setSignupData((prev) => ({ ...prev, institution: data.institution }));
    setStep('role');
    setSubmitError(null);
  };

  const handleRoleSubmit = async (data: SignupRoleData) => {
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const finalData = { ...signupData, role: data.role };
      await authService.signupUser(finalData.email, finalData.password, finalData.institution, finalData.role);
      setIsSuccess(true);
    } catch (error: any) {
      setSubmitError(error.message || 'Signup failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const goBack = () => {
    setSubmitError(null);
    if (step === 'password') setStep('email');
    else if (step === 'institution') setStep('password');
    else if (step === 'role') setStep('institution');
  };

  const handleSuccess = () => {
    navigate('/');
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-app px-4 py-8">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-lg shadow-card p-8 text-center">
            <div className="mb-6 inline-flex items-center justify-center w-16 h-16 bg-success-100 rounded-full">
              <svg className="w-8 h-8 text-success-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>

            <h2 className="text-2xl font-bold text-charcoal-900 mb-2">Account created!</h2>
            <p className="text-charcoal-600 mb-6">
              Welcome to Aurved Admin. Your account has been successfully created.
            </p>

            <button
              onClick={handleSuccess}
              className="w-full py-3 px-4 bg-primary-500 text-white rounded-lg font-medium hover:bg-primary-600 transition-all min-h-[44px]"
            >
              Get started
            </button>
          </div>
        </div>
      </div>
    );
  }

  const stepNumber = step === 'email' ? 1 : step === 'password' ? 2 : step === 'institution' ? 3 : 4;
  const totalSteps = 4;

  return (
    <div className="min-h-screen flex items-center justify-center bg-app px-4 py-8">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-charcoal-900 mb-2">Create your account</h1>
          <p className="text-charcoal-600">
            Step {stepNumber} of {totalSteps}
          </p>
        </div>

        {/* Progress bar */}
        <div className="mb-8">
          <div className="flex gap-2">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <div
                key={i}
                className={`flex-1 h-1 rounded-full transition-colors ${
                  i < stepNumber ? 'bg-primary-500' : 'bg-charcoal-200'
                }`}
              />
            ))}
          </div>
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
            <form onSubmit={emailForm.handleSubmit(handleEmailNext) as any}>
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
                disabled={emailForm.formState.isSubmitting}
                className="w-full py-3 px-4 bg-primary-500 text-white rounded-lg font-medium hover:bg-primary-600 disabled:bg-charcoal-300 disabled:cursor-not-allowed flex items-center justify-center min-h-[44px]"
              >
                {emailForm.formState.isSubmitting ? (
                  <>
                    <Loader size={18} className="mr-2 animate-spin" />
                    Loading...
                  </>
                ) : (
                  <>
                    {strings.common.next}
                    <ArrowRight size={18} className="ml-2" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* Step 2: Password */}
          {step === 'password' && (
            <form onSubmit={passwordForm.handleSubmit(handlePasswordNext) as any}>
              <div className="mb-5">
                <FormInput
                  label="Password"
                  placeholder="••••••••"
                  type={showPassword ? 'text' : 'password'}
                  {...passwordForm.register('password')}
                  error={passwordForm.formState.errors.password?.message}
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

              {passwordForm.watch('password') && (
                <div className="mb-5">
                  <PasswordStrengthIndicator password={passwordForm.watch('password')} />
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
                  disabled={passwordForm.formState.isSubmitting}
                  className="flex-1 py-3 px-4 bg-primary-500 text-white rounded-lg font-medium hover:bg-primary-600 disabled:bg-charcoal-300 disabled:cursor-not-allowed flex items-center justify-center min-h-[44px]"
                >
                  {strings.common.next}
                  <ArrowRight size={18} className="ml-2" />
                </button>
              </div>
            </form>
          )}

          {/* Step 3: Institution */}
          {step === 'institution' && (
            <form onSubmit={institutionForm.handleSubmit(handleInstitutionNext) as any}>
              <div className="mb-6">
                <FormSelect
                  label="Institution"
                  {...institutionForm.register('institution')}
                  error={institutionForm.formState.errors.institution?.message}
                  required
                  options={[
                    { value: 'inst-001', label: 'Springfield High School' },
                    { value: 'inst-002', label: 'Central Academy' },
                    { value: 'inst-003', label: 'University of Excellence' },
                    { value: 'inst-004', label: 'Modern College' },
                  ]}
                  hint="Select your institution"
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
                  disabled={institutionForm.formState.isSubmitting}
                  className="flex-1 py-3 px-4 bg-primary-500 text-white rounded-lg font-medium hover:bg-primary-600 disabled:bg-charcoal-300 disabled:cursor-not-allowed flex items-center justify-center min-h-[44px]"
                >
                  {strings.common.next}
                  <ArrowRight size={18} className="ml-2" />
                </button>
              </div>
            </form>
          )}

          {/* Step 4: Role */}
          {step === 'role' && (
            <form onSubmit={roleForm.handleSubmit(handleRoleSubmit) as any}>
              <div className="mb-6">
                <label className="block text-sm font-medium text-charcoal-800 mb-4">
                  Select your role
                </label>

                <div className="space-y-3">
                  {[
                    { value: 'teacher' as const, label: 'Teacher', desc: 'Manage classes and students' },
                    { value: 'admin' as const, label: 'Admin', desc: 'Manage institution settings' },
                    { value: 'principal' as const, label: 'Principal', desc: 'Full administrative access' },
                  ].map((role) => (
                    <label
                      key={role.value}
                      className="flex items-center p-4 border-2 border-charcoal-200 rounded-lg cursor-pointer hover:border-primary-300 transition-colors"
                    >
                      <input
                        type="radio"
                        value={role.value}
                        {...roleForm.register('role')}
                        className="sr-only peer"
                      />
                      <div className="flex-shrink-0 w-5 h-5 border-2 border-charcoal-300 rounded-full peer-checked:border-primary-500 peer-checked:bg-primary-500 transition-colors" />
                      <div className="ml-4 flex-1">
                        <p className="font-medium text-charcoal-900">{role.label}</p>
                        <p className="text-sm text-charcoal-600">{role.desc}</p>
                      </div>
                    </label>
                  ))}
                </div>

                {roleForm.formState.errors.role && (
                  <p className="mt-2 text-sm text-danger-600">{roleForm.formState.errors.role?.message as string}</p>
                )}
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
                      Creating...
                    </>
                  ) : (
                    'Create account'
                  )}
                </button>
              </div>
            </form>
          )}

          {/* Sign in link */}
          {!isSuccess && step !== undefined && (
            <div className="mt-6 text-center">
              <p className="text-charcoal-600 text-sm">
                Already have an account?{' '}
                <Link
                  to="/auth/login"
                  className="text-primary-600 hover:text-primary-700 transition-colors font-medium"
                >
                  Sign in
                </Link>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
