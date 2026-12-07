import { useState } from 'react';
import { Layers } from 'lucide-react';

interface MotionVisualProps {
  src: string;
  alt: string;
  aspectClass?: string;
  className?: string;
  edgeFade?: boolean;
  priority?: boolean;
}

export function MotionVisual({
  src,
  alt,
  aspectClass = 'aspect-video',
  className = '',
  edgeFade = true,
  priority = false,
}: MotionVisualProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${aspectClass} w-full bg-gradient-to-br from-neutral-900 via-black to-neutral-950 border border-white/15 flex flex-col items-center justify-center gap-3 p-6 text-center ${className}`}
      >
        <Layers className="w-8 h-8 text-neutral-500" aria-hidden="true" />
        <span className="text-xs text-neutral-400 max-w-xs">{alt}</span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden ${aspectClass} ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover select-none ${edgeFade ? 'ff-edge-fade' : ''}`}
      />
    </div>
  );
}
