import { Scissors } from 'lucide-react';
import { useEffect, useState } from 'react';

interface BarbershopImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  iconClassName?: string;
  loading?: 'lazy' | 'eager';
}

export function BarbershopImage({
  src,
  alt,
  className = '',
  iconClassName = 'w-6 h-6',
  loading = 'lazy',
}: BarbershopImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const trimmed = src?.trim() ?? '';

  if (!trimmed || hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-surface-container text-on-surface-variant/60 ${className}`}
      >
        <Scissors className={iconClassName} />
      </div>
    );
  }

  return (
    <img
      src={trimmed}
      alt={alt}
      loading={loading}
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
