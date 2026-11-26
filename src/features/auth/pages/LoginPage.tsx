/**
 * Login Page
 * Email/password authentication form with remember me checkbox
 */

import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, Loader } from 'lucide-react';
import { useForm } from '../../../hooks/useForm';
import { loginSchema, type LoginFormData } from '../../../schemas/auth';
import { authService } from '../../../services/authService';
import { FormInput } from '../../../shared/ui/FormInput';
import { FormCheckbox } from '../../../shared/ui/FormCheckbox';
import { strings } from '../../../strings/en';

export default function LoginPage() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    watch,
  } = useForm({ schema: loginSchema });

  const passwordValue = watch('password');

  const onSubmit = async (data: LoginFormData) => {
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      await authService.loginUser(data.email, data.password, data.rememberMe);
      navigate('/');
    } catch (error: any) {
      setSubmitError(error.message || 'Login failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-app px-4 py-8">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-charcoal-900 mb-2">Welcome back</h1>
          <p className="text-charcoal-600">Sign in to your Aurved admin account</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit) as any} className="bg-white rounded-lg shadow-card p-6 md:p-8">
          {/* Error message */}
          {submitError && (
            <div className="mb-6 p-4 bg-danger-50 border border-danger-200 rounded-lg flex items-start">
              <span className="text-danger-600 mr-3 flex-shrink-0 mt-0.5">⚠</span>
              <p className="text-sm text-danger-700">{submitError}</p>
            </div>
          )}

          {/* Email */}
          <div className="mb-5">
            <FormInput
              label={strings.common.email}
              placeholder="john@example.com"
              type="email"
              {...register('email')}
              error={errors.email?.message}
              required
              autoComplete="email"
              minLength={3}
            />
          </div>

          {/* Password */}
          <div className="mb-5">
            <FormInput
              label={strings.common.settings}
              placeholder="••••••••"
              type={showPassword ? 'text' : 'password'}
              {...register('password')}
              error={errors.password?.message}
              required
              autoComplete="current-password"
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

          {/* Remember me & Forgot password */}
          <div className="flex items-center justify-between mb-6">
            <FormCheckbox
              label="Remember me"
              {...register('rememberMe')}
              hint="Keep me signed in on this device"
            />
            <Link
              to="/auth/forgot-password"
              className="text-sm text-primary-600 hover:text-primary-700 transition-colors font-medium"
            >
              Forgot password?
            </Link>
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={isSubmitting || !isValid}
            className="w-full py-3 px-4 bg-primary-500 text-white rounded-lg font-medium transition-all duration-200 hover:bg-primary-600 disabled:bg-charcoal-300 disabled:cursor-not-allowed flex items-center justify-center min-h-[44px]"
            aria-busy={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader size={18} className="mr-2 animate-spin" />
                Signing in...
              </>
            ) : (
              strings.common.continue
            )}
          </button>

          {/* Sign up link */}
          <div className="mt-6 text-center">
            <p className="text-charcoal-600 text-sm">
              Don't have an account?{' '}
              <Link
                to="/auth/signup"
                className="text-primary-600 hover:text-primary-700 transition-colors font-medium"
              >
                Sign up
              </Link>
            </p>
          </div>
        </form>

        {/* Footer */}
        <div className="mt-8 text-center text-xs text-charcoal-500">
          <p>Protected by enterprise security. Data encrypted in transit.</p>
        </div>
      </div>
    </div>
  );
}
