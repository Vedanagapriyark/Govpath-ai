import { signInWithPopup } from 'firebase/auth';
import { AlertCircle, CheckCircle2, Loader2, X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { apiRequest } from '../lib/api.ts';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import type { AuthUser, UserProfile } from '../types.ts';

interface AuthModalProps {
  initialMode: 'login' | 'register';
  onClose: () => void;
  onLocalAuthSuccess: (token: string, user: AuthUser, profile: UserProfile) => void;
  onFirebaseAuthSuccess: () => Promise<void>;
}

type ModalMode = 'login' | 'register' | 'forgot' | 'reset';

export function AuthModal({
  initialMode,
  onClose,
  onLocalAuthSuccess,
  onFirebaseAuthSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<ModalMode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [previewCode, setPreviewCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfo(null);
    setGoogleLoading(true);
    try {
      await signInWithPopup(auth, googleAuthProvider);
      await onFirebaseAuthSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In could not be completed.';
      if (!msg.includes('popup-closed-by-user')) {
        setError('Unable to complete Google Sign-In. Please allow popups or use email sign-in.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);

    try {
      if (mode === 'register') {
        const res = await apiRequest<{ token: string; user: AuthUser; profile: UserProfile }>(
          '/api/auth/register',
          {
            method: 'POST',
            body: JSON.stringify({ name, email, password }),
          }
        );
        onLocalAuthSuccess(res.token, res.user, res.profile);
        onClose();
      } else if (mode === 'login') {
        const res = await apiRequest<{ token: string; user: AuthUser; profile: UserProfile }>(
          '/api/auth/login',
          {
            method: 'POST',
            body: JSON.stringify({ email, password }),
          }
        );
        onLocalAuthSuccess(res.token, res.user, res.profile);
        onClose();
      } else if (mode === 'forgot') {
        const res = await apiRequest<{ message: string; previewRecoveryCode?: string }>(
          '/api/auth/forgot-password',
          {
            method: 'POST',
            body: JSON.stringify({ email }),
          }
        );
        setInfo(res.message);
        if (res.previewRecoveryCode) {
          setPreviewCode(res.previewRecoveryCode);
          setRecoveryCode(res.previewRecoveryCode);
        }
        setMode('reset');
      } else if (mode === 'reset') {
        const res = await apiRequest<{ message: string }>('/api/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({ email, code: recoveryCode, newPassword }),
        });
        setInfo(res.message);
        setPreviewCode(null);
        setPassword('');
        setMode('login');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication request failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#F4DDD0] bg-white p-6 shadow-xl sm:p-8 dark:border-[#362B27] dark:bg-[#1E1816]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="auth-modal-title"
              className="font-display text-2xl font-semibold text-[#241C19] dark:text-[#FAF1EC]"
            >
              {mode === 'login' && 'Sign in to GovPath AI'}
              {mode === 'register' && 'Create your GovPath profile'}
              {mode === 'forgot' && 'Recover your password'}
              {mode === 'reset' && 'Set a new password'}
            </h2>
            <p className="mt-1 text-sm text-[#6E5E58] dark:text-[#B8A7A0]">
              {mode === 'login' && 'Access your saved profile, application steps, and AI chats.'}
              {mode === 'register' && 'Save your qualifications once to check eligibility across India.'}
              {mode === 'forgot' && 'Enter your email to generate a 15-minute recovery code.'}
              {mode === 'reset' && 'Enter the recovery code and choose a new password.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="cursor-pointer rounded-lg p-1.5 text-[#6E5E58] hover:bg-[#FEF2EA] hover:text-[#241C19] dark:text-[#B8A7A0] dark:hover:bg-[#27201D] dark:hover:text-[#FAF1EC]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {(mode === 'login' || mode === 'register') && (
          <div className="mt-6">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={googleLoading || loading}
              className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl border border-[#ECCAC0] bg-[#FFF8F4] px-4 py-2.5 text-sm font-semibold text-[#241C19] transition-colors hover:bg-[#FEF2EA] disabled:opacity-60 dark:border-[#3D312C] dark:bg-[#27201D] dark:text-[#FAF1EC] dark:hover:bg-[#322925]"
            >
              {googleLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.08.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.28v3.1A12 12 0 0 0 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.29v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
              )}
              <span>Continue with Google</span>
            </button>

            <div className="my-5 flex items-center gap-3 text-xs text-[#8C7B75] dark:text-[#988780]">
              <div className="h-px flex-1 bg-[#F4DDD0] dark:bg-[#362B27]" />
              <span>or use email</span>
              <div className="h-px flex-1 bg-[#F4DDD0] dark:bg-[#362B27]" />
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {info && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p>{info}</p>
              {previewCode && (
                <p className="mt-1 font-mono font-semibold">Recovery Code: {previewCode}</p>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                Full Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Ananya Sharma"
                className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] focus:border-[#D4654A] focus:outline-none dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] focus:border-[#D4654A] focus:outline-none dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
            />
          </div>

          {(mode === 'login' || mode === 'register') && (
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                  Password
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setInfo(null);
                      setMode('forgot');
                    }}
                    className="cursor-pointer text-xs font-medium text-[#C85A40] hover:underline dark:text-[#F08B71]"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                type="password"
                required
                minLength={mode === 'register' ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter password'}
                className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] focus:border-[#D4654A] focus:outline-none dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
              />
            </div>
          )}

          {mode === 'reset' && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                  6-Digit Recovery Code
                </label>
                <input
                  type="text"
                  required
                  value={recoveryCode}
                  onChange={(e) => setRecoveryCode(e.target.value)}
                  placeholder="Enter 6-digit code"
                  className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 font-mono text-sm text-[#241C19] focus:border-[#D4654A] focus:outline-none dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4D3F3A] dark:text-[#D5C6BF]">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="mt-1 w-full rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-sm text-[#241C19] focus:border-[#D4654A] focus:outline-none dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#D4654A] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#BD5238] disabled:opacity-60 dark:bg-[#D4654A] dark:hover:bg-[#E3775C]"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>
              {mode === 'login' && 'Sign In'}
              {mode === 'register' && 'Create Account'}
              {mode === 'forgot' && 'Generate Recovery Code'}
              {mode === 'reset' && 'Update Password'}
            </span>
          </button>
        </form>

        <div className="mt-5 text-center text-xs text-[#6E5E58] dark:text-[#B8A7A0]">
          {mode === 'login' ? (
            <>
              New to GovPath AI?{' '}
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setInfo(null);
                  setMode('register');
                }}
                className="cursor-pointer font-semibold text-[#C85A40] hover:underline dark:text-[#F08B71]"
              >
                Create a free profile
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setInfo(null);
                  setMode('login');
                }}
                className="cursor-pointer font-semibold text-[#C85A40] hover:underline dark:text-[#F08B71]"
              >
                Sign in
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
