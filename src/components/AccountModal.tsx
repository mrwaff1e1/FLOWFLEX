import { useEffect } from 'react';
import { LogOut, Star, User, X } from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';
import { formatNumber } from '../utils/modelStats';

interface AccountModalProps {
  isOpen: boolean;
  user: FirebaseUser | null;
  authReady: boolean;
  isSigningIn: boolean;
  authError: string | null;
  targetCount: number;
  animationsEnabled: boolean;
  onToggleAnimations: () => void;
  onClose: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onViewTargets: () => void;
}

export function AccountModal({
  isOpen,
  user,
  authReady,
  isSigningIn,
  authError,
  targetCount,
  animationsEnabled,
  onToggleAnimations,
  onClose,
  onSignIn,
  onSignOut,
  onViewTargets,
}: AccountModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-modal-title"
        className="w-full max-w-md ff-panel-3d text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-black border-b border-white/20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <User className="w-4 h-4 text-white" aria-hidden="true" />
            <h2 id="account-modal-title" className="text-base font-bold text-white">
              Flow Flex Account &amp; Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="p-1.5 text-white hover:bg-white hover:text-black transition-colors focus-visible:outline-2 focus-visible:outline-white"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {!authReady ? (
            <p className="text-sm text-neutral-400">Checking account session…</p>
          ) : user ? (
            <div className="space-y-5">
              <div className="border border-white/20 bg-[#0b0b10] p-4 space-y-1">
                <div className="text-xs text-neutral-400">Signed in as</div>
                <div className="text-base font-bold text-white break-words">
                  {user.displayName || 'Flow Flex Member'}
                </div>
                {user.email && (
                  <div className="text-xs font-mono text-neutral-400 break-all">
                    {user.email}
                  </div>
                )}
              </div>

              <div className="border border-white/20 bg-[#0b0b10] p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Star className="w-4 h-4 text-white" fill="currentColor" aria-hidden="true" />
                  <span className="text-sm text-neutral-200">Synced targeted models</span>
                </div>
                <span className="font-mono tabular-nums text-base font-bold text-white">
                  {formatNumber(targetCount)}
                </span>
              </div>

              {authError && (
                <p role="alert" className="text-xs text-white border border-white/40 bg-white/10 p-3">
                  {authError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewTargets();
                  }}
                  className="px-4 py-2.5 text-xs font-semibold ff-btn-primary-3d focus-visible:outline-2 focus-visible:outline-white"
                >
                  Open Targeted models
                </button>

                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium ff-btn-secondary-3d focus-visible:outline-2 focus-visible:outline-white"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="space-y-2">
                <h3 className="text-base font-bold text-white">
                  Save &amp; sync your targeted models
                </h3>
                <p className="text-sm text-neutral-300 leading-relaxed">
                  Create your Flow Flex account or sign in with Google to save your targeted
                  models shortlist to the cloud and compare them anytime.
                </p>
              </div>

              {targetCount > 0 && (
                <div className="border border-white/20 bg-[#0b0b10] p-3 text-xs text-neutral-300">
                  Your {formatNumber(targetCount)} locally targeted{' '}
                  {targetCount === 1 ? 'model' : 'models'} will automatically sync when you sign in.
                </div>
              )}

              {authError && (
                <p role="alert" className="text-xs text-white border border-white/40 bg-white/10 p-3">
                  {authError}
                </p>
              )}

              <button
                type="button"
                onClick={onSignIn}
                disabled={isSigningIn}
                className="w-full py-3 px-4 text-sm font-semibold ff-btn-primary-3d disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-white"
              >
                {isSigningIn ? 'Signing in…' : 'Sign in / Create account with Google'}
              </button>
            </div>
          )}

          {/* Performance / Lag-Free Mode Setting */}
          <div className="pt-5 border-t border-white/15 flex items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-sm font-semibold text-white">3D &amp; scroll animations</div>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Turn off if the 3D void or scroll parallax causes lag on your device.
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={animationsEnabled}
              aria-label="Toggle 3D and scroll animations"
              onClick={onToggleAnimations}
              className={`px-3.5 py-2 text-xs font-mono font-semibold border transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-white ${
                animationsEnabled
                  ? 'bg-white text-black border-white hover:bg-neutral-200'
                  : 'bg-black text-white border-white/40 hover:border-white'
              }`}
            >
              {animationsEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
