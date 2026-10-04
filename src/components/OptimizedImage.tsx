import React, { useRef, useState } from 'react';
import { getOptimizedImageUrl, handleImageFallback, FALLBACK_COURSE_URL } from '../utils/imageOptimizer';
import { useLazyImage } from '../utils/intersectionObserver';

export interface OptimizedImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src?: string | null;
  alt: string;
  className?: string;
  imgClassName?: string;
  targetWidth?: number;
  quality?: number;
  priority?: boolean;
  fallbackSrc?: string;
  fallbackPlaceholder?: React.ReactNode;
  onError?: (e: React.SyntheticEvent<HTMLImageElement, Event>) => void;
  onLoad?: (e: React.SyntheticEvent<HTMLImageElement, Event>) => void;
}

export function OptimizedImage({
  src,
  alt,
  className = '',
  imgClassName = '',
  targetWidth,
  quality = 75,
  priority = false,
  fallbackSrc = FALLBACK_COURSE_URL,
  fallbackPlaceholder,
  onError,
  onLoad,
  ...props
}: OptimizedImageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { isInView } = useLazyImage(containerRef, { priority });
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  // Se não houver src ou deu erro crítico
  if (!src && hasError) {
    if (fallbackPlaceholder) {
      return <>{fallbackPlaceholder}</>;
    }
  }

  const optimizedSrc = src
    ? getOptimizedImageUrl(src, { width: targetWidth, quality })
    : fallbackSrc;

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-[var(--muted)]/40 ${className}`}
    >
      {/* Skeleton / Shimmer suave enquanto o elemento não entrou na tela ou ainda está baixando */}
      {(!isInView || !isLoaded) && (
        <div 
          className="absolute inset-0 bg-gradient-to-r from-white/[0.03] via-white/[0.08] to-white/[0.03] animate-pulse pointer-events-none z-10"
          aria-hidden="true"
        />
      )}

      {/* A tag <img> só recebe o src REAL quando estiver próximo à viewport (ou se for priority) */}
      {isInView && (
        <img
          src={optimizedSrc}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={(e) => {
            setIsLoaded(true);
            if (onLoad) onLoad(e);
          }}
          onError={(e) => {
            setHasError(true);
            handleImageFallback(e, fallbackSrc);
            if (onError) onError(e);
          }}
          className={`w-full h-full object-cover transition-opacity duration-500 ease-out ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          } ${imgClassName}`}
          {...props}
        />
      )}
    </div>
  );
}

export default OptimizedImage;
