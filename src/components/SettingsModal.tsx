import { useEffect } from 'react';
import { Settings, Star, Trash2, X } from 'lucide-react';
import { formatNumber } from '../utils/modelStats';

interface SettingsModalProps {
  isOpen: boolean;
  targetCount: number;
  animationsEnabled: boolean;
  onToggleAnimations: () => void;
  onClearTargets: () => void;
  onClose: () => void;
  onViewTargets: () => void;
}

export function SettingsModal({
  isOpen,
  targetCount,
  animationsEnabled,
  onToggleAnimations,
  onClearTargets,
  onClose,
  onViewTargets,
}: SettingsModalProps) {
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
        aria-labelledby="settings-modal-title"
        className="w-full max-w-md ff-panel-3d text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-black border-b border-white/20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Settings className="w-4 h-4 text-white" aria-hidden="true" />
            <h2 id="settings-modal-title" className="text-base font-bold text-white">
              Flow Flex Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings modal"
            className="p-1.5 text-white hover:bg-white hover:text-black transition-colors focus-visible:outline-2 focus-visible:outline-white"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Performance / Lag-Free Mode Setting */}
          <div className="flex items-center justify-between gap-4">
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

          {/* Local Targeted Models Summary */}
          <div className="pt-5 border-t border-white/15 space-y-4">
            <div className="border border-white/20 bg-[#0b0b10] p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Star className="w-4 h-4 text-white" fill="currentColor" aria-hidden="true" />
                <div>
                  <div className="text-sm text-neutral-200">Saved targeted models</div>
                  <div className="text-xs text-neutral-400">Stored locally in this browser</div>
                </div>
              </div>
              <span className="font-mono tabular-nums text-base font-bold text-white">
                {formatNumber(targetCount)}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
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

              {targetCount > 0 && (
                <button
                  type="button"
                  onClick={() => void onClearTargets()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium ff-btn-secondary-3d focus-visible:outline-2 focus-visible:outline-white"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Clear targeted</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
