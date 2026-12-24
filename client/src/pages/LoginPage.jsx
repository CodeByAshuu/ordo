import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import { useAuth } from '../hooks/useAuth';
import { getDashboardPath } from '../utils/roleRedirect';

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

function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  function validate() {
    const nextErrors = {};
    if (!email.trim()) {
      nextErrors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!password) {
      nextErrors.password = 'Password is required.';
    }
    return nextErrors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setAuthError('');
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setIsLoading(true);
    try {
      const user = await login({ email, password });
      navigate(getDashboardPath(user.role), { replace: true });
    } catch (error) {
      setAuthError(
        error.response?.data?.message || 'Unable to sign in. Please check your credentials.'
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthLayout>
      <div>
        <h2 className="text-[28px] leading-tight font-semibold tracking-[-0.02em] text-[#0F172A]">
          Welcome back
        </h2>
        <p className="mt-1.5 text-sm text-[#475569]">Sign in to continue to Ordo.</p>

        {authError && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-3 text-sm text-[#991B1B]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
            <span>{authError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          {/* Email */}
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-[#0F172A]">
              Email address
            </label>
            <input
              id="login-email"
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
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="block text-sm font-medium text-[#0F172A]">
                Password
              </label>
              <Link
                to="/login"
                onClick={(e) => e.preventDefault()}
                className="text-xs font-medium text-[#4F46E5] hover:text-[#4338CA]"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                }}
                placeholder="••••••••"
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
          </div>

          {/* Remember me */}
          <div className="flex items-center">
            <input
              id="remember-me"
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-[#CBD5E1] text-[#4F46E5] focus:ring-[#4F46E5]"
            />
            <label htmlFor="remember-me" className="ml-2 text-sm text-[#475569]">
              Remember me for 30 days
            </label>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#4F46E5] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#4338CA] focus:ring-2 focus:ring-[#4F46E5]/40 focus:outline-none disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{isLoading ? 'Signing in...' : 'Sign In'}</span>
          </button>
        </form>

        {/* Divider */}
        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#E2E8F0]" />
          <span className="text-xs font-medium text-[#64748B]">or continue with</span>
          <div className="h-px flex-1 bg-[#E2E8F0]" />
        </div>

        {/* Google Sign-In (visual only) */}
        <button
          type="button"
          className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-medium text-[#0F172A] shadow-xs transition hover:bg-[#F8FAFC] focus:ring-2 focus:ring-[#4F46E5]/20 focus:outline-none"
        >
          <GoogleIcon />
          <span>Continue with Google</span>
        </button>

        {/* Footer */}
        <p className="mt-6 text-center text-sm text-[#475569]">
          Don&apos;t have an account?{' '}
          <Link to="/signup" className="font-semibold text-[#4F46E5] hover:text-[#4338CA]">
            Create one
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}

export default LoginPage;
