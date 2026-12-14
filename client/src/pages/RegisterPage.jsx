import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff, ArrowRight, Check, Loader2, AlertCircle } from 'lucide-react';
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

function evaluatePassword(pw = '') {
  const hasLen = pw.length >= 8;
  const hasLetter = /[A-Za-z]/.test(pw);
  const hasNumber = /[0-9]/.test(pw);
  const hasExtra = pw.length >= 12 || /[^A-Za-z0-9]/.test(pw);
  const score = (hasLen ? 1 : 0) + (hasLetter ? 1 : 0) + (hasNumber ? 1 : 0) + (hasExtra ? 1 : 0);

  let label = 'Weak';
  let barColor = 'bg-[#EF4444]';
  let textColor = 'text-[#DC2626]';
  let widthPct = pw.length ? 33 : 0;

  if (score >= 4) {
    label = 'Strong';
    barColor = 'bg-[#1DB87A]';
    textColor = 'text-[#128658]';
    widthPct = 100;
  } else if (score === 3) {
    label = 'Medium';
    barColor = 'bg-[#FFC53D]';
    textColor = 'text-[#A16207]';
    widthPct = 66;
  }

  return { hasLen, hasLetter, hasNumber, valid: hasLen && hasLetter && hasNumber, label, barColor, textColor, widthPct };
}

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();

  const strength = useMemo(() => evaluatePassword(password), [password]);

  const handleGoogleSignUp = async () => {
    try {
      setErrorMsg('');
      setGoogleLoading(true);
      const res = await authService.googleLogin({
        demo: true,
        email: 'demo@zeiss.studio',
        name: 'Aarav Sharma',
        referralCode: referralCode.trim() || undefined,
      });
      setAuth(res.token, res.user);
      toast.success('Welcome! 5 credits added');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.error || 'Google sign-up failed';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (name.trim().length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!strength.valid) {
      setErrorMsg('Password must be 8+ characters and include at least 1 letter and 1 number.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (!agreeTerms) {
      setErrorMsg('Please agree to the Terms & Privacy Policy to continue.');
      return;
    }

    try {
      setLoading(true);
      const res = await authService.register({
        name: name.trim(),
        email: email.trim(),
        password,
        referralCode: referralCode.trim() || undefined,
      });
      setAuth(res.token, res.user);
      toast.success('Welcome! 5 credits added');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const status = err.response?.status;
      const msg =
        status === 429
          ? 'Too many attempts, try later'
          : err.response?.data?.error || 'Could not create account';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFBF5] text-[#191817] flex flex-col items-center justify-center px-4 py-10 relative overflow-hidden">
      <div className="grain-overlay absolute inset-0" />

      <Link to="/" className="relative z-10 inline-flex items-center mb-6">
        <BrandLogo variant="light" size="lg" showSubtitle />
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md rounded-3xl bg-white border border-[#EDE6DA] p-7 sm:p-8 shadow-[0_20px_50px_rgba(25,24,23,0.07)] space-y-5"
      >
        <div>
          <h1 className="font-display text-3xl font-bold text-[#191817]">Create your account</h1>
          <p className="text-sm text-[#5A5650] mt-1">
            Start editing in seconds with 5 free studio credits.
          </p>
        </div>

        {/* Google Sign Up */}
        <button
          type="button"
          disabled={googleLoading || loading}
          onClick={handleGoogleSignUp}
          className="w-full h-11 px-5 rounded-full bg-white hover:bg-[#FFFBF5] border border-[#EDE6DA] hover:border-[#191817]/30 text-sm font-semibold text-[#191817] inline-flex items-center justify-center gap-2.5 transition-all duration-200 hover:-translate-y-0.5 shadow-xs disabled:opacity-50"
        >
          {googleLoading ? <Loader2 className="w-4 h-4 animate-spin text-[#FF5C28]" /> : <GoogleGIcon />}
          <span>Sign up with Google</span>
        </button>

        <div className="relative flex items-center justify-center">
          <div className="border-t border-[#EDE6DA] w-full" />
          <span className="bg-white px-3 text-xs text-[#9A948C] whitespace-nowrap">
            or sign up with email
          </span>
          <div className="border-t border-[#EDE6DA] w-full" />
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="p-3.5 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626] flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-3.5">
          <div className="space-y-1">
            <label htmlFor="reg-name" className="text-xs font-semibold text-[#5A5650]">
              Full Name
            </label>
            <Input
              id="reg-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Priya Patel"
              required
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="reg-email" className="text-xs font-semibold text-[#5A5650]">
              Email address
            </label>
            <Input
              id="reg-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="priya@store.in"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-password" className="text-xs font-semibold text-[#5A5650]">
              Password
            </label>
            <div className="relative">
              <Input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 chars with letter & number"
                className="pr-11"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#9A948C] hover:text-[#191817]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* Password Strength Bar + Checklist */}
            {password.length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#9A948C]">Strength</span>
                  <span className={`font-mono font-semibold ${strength.textColor}`}>{strength.label}</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[#FFF3E6] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 rounded-full ${strength.barColor}`}
                    style={{ width: `${strength.widthPct}%` }}
                  />
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                  {[
                    { ok: strength.hasLen, text: '8+ chars' },
                    { ok: strength.hasLetter, text: '1 letter' },
                    { ok: strength.hasNumber, text: '1 number' },
                  ].map((rule) => (
                    <span
                      key={rule.text}
                      className={`inline-flex items-center gap-1 ${
                        rule.ok ? 'text-[#128658] font-medium' : 'text-[#9A948C]'
                      }`}
                    >
                      <Check className="w-3 h-3" strokeWidth={2.5} />
                      {rule.text}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="reg-confirm" className="text-xs font-semibold text-[#5A5650]">
              Confirm Password
            </label>
            <Input
              id="reg-confirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              required
            />
            {confirmPassword && confirmPassword !== password && (
              <p className="text-[11px] text-[#DC2626]">Passwords do not match</p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="reg-ref" className="text-xs font-semibold text-[#5A5650]">
              Referral code (optional — +3 bonus credits)
            </label>
            <Input
              id="reg-ref"
              value={referralCode}
              onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
              placeholder="ZIESS-AARAV"
              className="font-mono uppercase"
            />
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#5A5650] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={agreeTerms}
              onChange={(e) => setAgreeTerms(e.target.checked)}
              className="w-4 h-4 mt-0.5 rounded accent-[#FF5C28] cursor-pointer"
            />
            <span>I agree to the ZIESS Terms of Service &amp; Privacy Policy</span>
          </label>

          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading || googleLoading}>
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Creating account...
              </>
            ) : (
              <>
                Create Account — Get 5 Free Credits
                <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
              </>
            )}
          </Button>
        </form>

        <div className="text-center text-xs text-[#5A5650] pt-1">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#FF5C28] hover:underline">
            Sign in →
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
