import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, ArrowRight, Loader2, CheckCircle2, X, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import BrandLogo from '../components/BrandLogo';
import { authService } from '../services/auth.service';
import { useAuthStore } from '../store/authStore';

function GoogleGIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Forgot password modal state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);
  const [devResetToken, setDevResetToken] = useState('');

  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/dashboard';

  const handleGoogleSignIn = async () => {
    try {
      setErrorMsg('');
      setGoogleLoading(true);
      const res = await authService.googleLogin({
        demo: true,
        email: 'demo@zeiss.studio',
        name: 'Aarav Sharma',
      });
      setAuth(res.token, res.user);
      toast.success(`Welcome to the studio, ${res.user.name}`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const msg = err.response?.data?.error || 'Google sign-in failed';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim() || !password) {
      setErrorMsg('Please enter your email and password.');
      return;
    }
    try {
      setLoading(true);
      const res = await authService.login({ email: email.trim(), password });
      setAuth(res.token, res.user);
      if (rememberMe) {
        localStorage.setItem('zeiss_remember_email', email.trim());
      } else {
        localStorage.removeItem('zeiss_remember_email');
      }
      toast.success(`Welcome back, ${res.user.name}`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const status = err.response?.status;
      const msg =
        status === 429
          ? 'Too many attempts, try later'
          : err.response?.data?.error || 'Invalid email or password';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    if (!forgotEmail.trim()) return;
    try {
      setForgotLoading(true);
      const res = await authService.forgotPassword(forgotEmail.trim());
      setForgotSent(true);
      if (res.devToken) setDevResetToken(res.devToken);
      toast.success('Reset instructions sent');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not process request');
    } finally {
      setForgotLoading(false);
    }
  };

  const fillDemoCredentials = () => {
    setEmail('demo@zeiss.studio');
    setPassword('zeiss123');
    setErrorMsg('');
  };

  return (
    <div className="min-h-screen bg-[#FFFBF5] text-[#191817] flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden">
      <div className="grain-overlay absolute inset-0" />

      <Link to="/" className="relative z-10 inline-flex items-center mb-7">
        <BrandLogo variant="light" size="lg" showSubtitle />
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md rounded-3xl bg-white border border-[#EDE6DA] p-7 sm:p-8 shadow-[0_20px_50px_rgba(25,24,23,0.07)] space-y-6"
      >
        <div>
          <h1 className="font-display text-3xl font-bold text-[#191817]">Welcome back</h1>
          <p className="text-sm text-[#5A5650] mt-1">
            Sign in to open your studio, credits, and saved creations.
          </p>
        </div>

        {/* TOP: Google Login Button */}
        <button
          type="button"
          disabled={googleLoading || loading}
          onClick={handleGoogleSignIn}
          className="w-full h-11 px-5 rounded-full bg-white hover:bg-[#FFFBF5] border border-[#EDE6DA] hover:border-[#191817]/30 text-sm font-semibold text-[#191817] inline-flex items-center justify-center gap-2.5 transition-all duration-200 hover:-translate-y-0.5 shadow-xs disabled:opacity-50"
        >
          {googleLoading ? <Loader2 className="w-4 h-4 animate-spin text-[#FF5C28]" /> : <GoogleGIcon />}
          <span>Continue with Google</span>
        </button>

        {/* Divider */}
        <div className="relative flex items-center justify-center">
          <div className="border-t border-[#EDE6DA] w-full" />
          <span className="bg-white px-3 text-xs text-[#9A948C] whitespace-nowrap">
            or continue with email
          </span>
          <div className="border-t border-[#EDE6DA] w-full" />
        </div>

        {/* Inline Error Alert */}
        {errorMsg && (
          <div
            role="alert"
            className="p-3.5 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626] flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Email + Password Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="text-xs font-semibold text-[#5A5650]">
              Email address
            </label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@studio.in"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-password" className="text-xs font-semibold text-[#5A5650]">
              Password
            </label>
            <div className="relative">
              <Input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="pr-11"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#9A948C] hover:text-[#191817] transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs pt-0.5">
            <label className="inline-flex items-center gap-2 text-[#5A5650] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded accent-[#FF5C28] cursor-pointer"
              />
              <span>Remember me</span>
            </label>
            <button
              type="button"
              onClick={() => {
                setForgotEmail(email);
                setForgotSent(false);
                setDevResetToken('');
                setForgotOpen(true);
              }}
              className="font-semibold text-[#FF5C28] hover:underline"
            >
              Forgot password?
            </button>
          </div>

          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading || googleLoading}>
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                Login
                <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
              </>
            )}
          </Button>
        </form>

        {/* Bottom Switch to Register */}
        <div className="text-center text-xs text-[#5A5650] pt-1">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-semibold text-[#FF5C28] hover:underline">
            Create account →
          </Link>
        </div>
      </motion.div>

      {/* Demo Hint Box */}
      <div className="relative z-10 mt-5 px-4 py-2.5 rounded-2xl bg-[#FFF3E6] border border-[#EDE6DA] flex flex-wrap items-center justify-center gap-2 text-xs text-[#5A5650]">
        <span>Demo account:</span>
        <code className="font-mono font-semibold text-[#191817]">demo@zeiss.studio / zeiss123</code>
        <button
          type="button"
          onClick={fillDemoCredentials}
          className="font-semibold text-[#FF5C28] hover:underline"
        >
          Fill
        </button>
      </div>

      {/* Forgot Password Modal */}
      <AnimatePresence>
        {forgotOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#191817]/50 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-md rounded-3xl bg-white border border-[#EDE6DA] p-7 shadow-2xl space-y-5 relative"
            >
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="absolute top-5 right-5 w-8 h-8 rounded-full hover:bg-[#FFF3E6] flex items-center justify-center text-[#9A948C] hover:text-[#191817]"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>

              {forgotSent ? (
                <div className="space-y-4 text-center py-2">
                  <div className="w-12 h-12 rounded-full bg-[#E9F9F1] text-[#1DB87A] flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[#191817]">Check your email</h2>
                    <p className="text-sm text-[#5A5650] mt-1">
                      If an account exists for <strong className="text-[#191817]">{forgotEmail}</strong>, we sent a password reset link valid for 1 hour.
                    </p>
                  </div>
                  {devResetToken && (
                    <div className="p-3.5 rounded-2xl bg-[#FFF3E6] border border-[#FFC53D] text-left space-y-2">
                      <div className="font-mono text-[11px] font-semibold text-[#191817]">
                        Dev Mode Reset Link
                      </div>
                      <Link
                        to={`/reset-password?token=${devResetToken}`}
                        onClick={() => setForgotOpen(false)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF5C28] hover:underline"
                      >
                        Open Reset Password Page →
                      </Link>
                    </div>
                  )}
                  <Button variant="secondary" className="w-full" onClick={() => setForgotOpen(false)}>
                    Back to Login
                  </Button>
                </div>
              ) : (
                <>
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[#191817]">Reset password</h2>
                    <p className="text-sm text-[#5A5650] mt-1">
                      Enter your email address and we&apos;ll send you a secure reset link.
                    </p>
                  </div>
                  <form onSubmit={handleForgotSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#5A5650]">Email address</label>
                      <Input
                        type="email"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="you@studio.in"
                        required
                      />
                    </div>
                    <Button type="submit" variant="primary" size="lg" className="w-full" disabled={forgotLoading}>
                      {forgotLoading ? 'Sending link...' : 'Send Reset Link'}
                    </Button>
                  </form>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
