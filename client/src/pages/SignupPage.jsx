import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import { useAuth } from '../hooks/useAuth';

function GoogleIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function getPasswordStrength(password) {
  if (!password) return { score: 0, label: '', color: 'bg-[#E2E8F0]' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  const levels = [
    { label: 'Weak', color: 'bg-[#DC2626]' },
    { label: 'Weak', color: 'bg-[#DC2626]' },
    { label: 'Fair', color: 'bg-[#B45309]' },
    { label: 'Good', color: 'bg-[#4F46E5]' },
    { label: 'Strong', color: 'bg-[#15803D]' },
  ];

  return { score, ...levels[score] };
}

function SignupPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const strength = getPasswordStrength(password);

  function validate() {
    const nextErrors = {};
    if (!fullName.trim()) nextErrors.fullName = 'Full name is required.';
    if (!email.trim()) {
      nextErrors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!password) {
      nextErrors.password = 'Password is required.';
    } else if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    }
    if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }
    if (!acceptTerms) {
      nextErrors.acceptTerms = 'You must accept the terms and conditions.';
    }
    return nextErrors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setIsSuccess(false);
    setServerError('');
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setIsLoading(true);
    try {
      await register({ name: fullName, email, password });
      setIsSuccess(true);
      setTimeout(() => {
        navigate('/login', { replace: true });
      }, 900);
    } catch (error) {
      setServerError(
        error.response?.data?.message || 'Unable to create account. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthLayout>
      <div>
        <h2 className="text-[28px] leading-tight font-semibold tracking-[-0.02em] text-[#0F172A]">
          Create your account
        </h2>
        <p className="mt-1.5 text-sm text-[#475569]">
          Start managing queues effortlessly with Ordo.
        </p>

        {serverError && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-3 text-sm text-[#991B1B]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
            <span>{serverError}</span>
          </div>
        )}

        {isSuccess && (
          <div
            role="status"
            className="mt-5 flex items-start gap-2.5 rounded-lg border border-[#BBF7D0] bg-[#DCFCE7] px-3.5 py-3 text-sm text-[#14532D]"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
            <span>Account created! Redirecting to sign in...</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          {/* Full Name */}
          <div>
            <label htmlFor="signup-name" className="block text-sm font-medium text-[#0F172A]">
              Full name
            </label>
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: '' }));
              }}
              placeholder="Alex Morgan"
              className={`mt-1.5 block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder-[#94A3B8] transition focus:ring-2 focus:outline-none ${
                errors.fullName
                  ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/20'
                  : 'border-[#E2E8F0] focus:border-[#4F46E5] focus:ring-[#4F46E5]/20'
              }`}
            />
            {errors.fullName && <p className="mt-1.5 text-xs text-[#DC2626]">{errors.fullName}</p>}
          </div>

          {/* Email */}
          <div>
            <label htmlFor="signup-email" className="block text-sm font-medium text-[#0F172A]">
              Email address
            </label>
            <input
              id="signup-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
              }}
              placeholder="you@company.com"
              className={`mt-1.5 block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder-[#94A3B8] transition focus:ring-2 focus:outline-none ${
                errors.email
                  ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/20'
                  : 'border-[#E2E8F0] focus:border-[#4F46E5] focus:ring-[#4F46E5]/20'
              }`}
            />
            {errors.email && <p className="mt-1.5 text-xs text-[#DC2626]">{errors.email}</p>}
          </div>

          {/* Password */}
          <div>
            <label htmlFor="signup-password" className="block text-sm font-medium text-[#0F172A]">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                }}
                placeholder="At least 8 characters"
                className={`block w-full rounded-lg border bg-white py-2.5 pr-10 pl-3.5 text-sm text-[#0F172A] placeholder-[#94A3B8] transition focus:ring-2 focus:outline-none ${
                  errors.password
                    ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/20'
                    : 'border-[#E2E8F0] focus:border-[#4F46E5] focus:ring-[#4F46E5]/20'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#64748B] hover:text-[#0F172A]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && <p className="mt-1.5 text-xs text-[#DC2626]">{errors.password}</p>}

            {/* Password Strength Indicator */}
            {password && (
              <div className="mt-2">
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4].map((level) => (
                    <div
                      key={level}
                      className={`h-1.5 flex-1 rounded-full transition-colors ${
                        strength.score >= level ? strength.color : 'bg-[#E2E8F0]'
                      }`}
                    />
                  ))}
                </div>
                <p className="mt-1 text-xs text-[#64748B]">
                  Strength: <span className="font-medium text-[#0F172A]">{strength.label}</span>
                </p>
              </div>
            )}
          </div>

          {/* Confirm Password */}
          <div>
            <label htmlFor="signup-confirm" className="block text-sm font-medium text-[#0F172A]">
              Confirm password
            </label>
            <div className="relative mt-1.5">
              <input
                id="signup-confirm"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (errors.confirmPassword) {
                    setErrors((prev) => ({ ...prev, confirmPassword: '' }));
                  }
                }}
                placeholder="Re-enter your password"
                className={`block w-full rounded-lg border bg-white py-2.5 pr-10 pl-3.5 text-sm text-[#0F172A] placeholder-[#94A3B8] transition focus:ring-2 focus:outline-none ${
                  errors.confirmPassword
                    ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/20'
                    : 'border-[#E2E8F0] focus:border-[#4F46E5] focus:ring-[#4F46E5]/20'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#64748B] hover:text-[#0F172A]"
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="mt-1.5 text-xs text-[#DC2626]">{errors.confirmPassword}</p>
            )}
          </div>

          {/* Terms and conditions */}
          <div>
            <div className="flex items-start">
              <input
                id="accept-terms"
                type="checkbox"
                checked={acceptTerms}
                onChange={(e) => {
                  setAcceptTerms(e.target.checked);
                  if (errors.acceptTerms) setErrors((prev) => ({ ...prev, acceptTerms: '' }));
                }}
                className="mt-0.5 h-4 w-4 rounded border-[#CBD5E1] text-[#4F46E5] focus:ring-[#4F46E5]"
              />
              <label htmlFor="accept-terms" className="ml-2 text-xs leading-relaxed text-[#475569]">
                I agree to Ordo&apos;s{' '}
                <a href="#terms" onClick={(e) => e.preventDefault()} className="font-medium text-[#4F46E5] hover:underline">
                  Terms of Service
                </a>{' '}
                and{' '}
                <a href="#privacy" onClick={(e) => e.preventDefault()} className="font-medium text-[#4F46E5] hover:underline">
                  Privacy Policy
                </a>
                .
              </label>
            </div>
            {errors.acceptTerms && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.acceptTerms}</p>
            )}
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#4F46E5] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#4338CA] focus:ring-2 focus:ring-[#4F46E5]/40 focus:outline-none disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{isLoading ? 'Creating account...' : 'Create Account'}</span>
          </button>
        </form>

        {/* Divider */}
        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#E2E8F0]" />
          <span className="text-xs font-medium text-[#64748B]">or continue with</span>
          <div className="h-px flex-1 bg-[#E2E8F0]" />
        </div>

        {/* Google Sign-Up (visual only) */}
        <button
          type="button"
          className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-medium text-[#0F172A] shadow-xs transition hover:bg-[#F8FAFC] focus:ring-2 focus:ring-[#4F46E5]/20 focus:outline-none"
        >
          <GoogleIcon />
          <span>Continue with Google</span>
        </button>

        {/* Footer */}
        <p className="mt-6 text-center text-sm text-[#475569]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#4F46E5] hover:text-[#4338CA]">
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}

export default SignupPage;
