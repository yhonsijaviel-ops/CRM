import { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { COMBO_IMAGES, ComboImageKey } from '../types/crm';

interface FoodImageProps {
  imageKey: ComboImageKey;
  alt: string;
  className?: string;
}

export function FoodImage({ imageKey, alt, className = '' }: FoodImageProps) {
  const [failed, setFailed] = useState(false);
  const src = COMBO_IMAGES[imageKey] || COMBO_IMAGES.custom;

  if (failed) {
    return (
      <div
        className={`bg-gradient-to-br from-zinc-100 to-zinc-200 flex flex-col items-center justify-center text-zinc-500 p-3 ${className}`}
        role="img"
        aria-label={alt}
      >
        <UtensilsCrossed className="w-6 h-6 mb-1.5 text-zinc-400" />
        <span className="text-xs font-medium text-zinc-600 text-center line-clamp-1">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
