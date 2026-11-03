import React, { useEffect, useRef, useState } from 'react';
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
  const [usingFallback, setUsingFallback] = useState(false);

  useEffect(() => {
    setIsLoaded(false);
    setHasError(false);
    setUsingFallback(false);
  }, [src, fallbackSrc]);

  // Se não houver src ou deu erro crítico
  if (!src && hasError) {
    if (fallbackPlaceholder) {
      return <>{fallbackPlaceholder}</>;
    }
  }

  const optimizedSrc = usingFallback ? fallbackSrc : src
    ? getOptimizedImageUrl(src, { width: targetWidth, quality })
    : fallbackSrc;

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-[var(--muted)]/40 ${className}`}
    >
      {/* Skeleton / Shimmer suave enquanto o elemento não entrou na tela ou ainda está baixando */}
      {!hasError && (!isInView || !isLoaded) && (
        <div 
          className="absolute inset-0 bg-gradient-to-r from-white/[0.03] via-white/[0.08] to-white/[0.03] animate-pulse pointer-events-none z-10"
          aria-hidden="true"
        />
      )}

      {/* A tag <img> só recebe o src REAL quando estiver próximo à viewport (ou se for priority) */}
      {hasError && (fallbackPlaceholder || (
        <div role="img" aria-label={`${alt}: imagem temporariamente indisponível`} className="flex h-full min-h-24 items-center justify-center p-4 text-center text-xs text-[var(--muted-foreground)]">
          Imagem temporariamente indisponível
        </div>
      ))}
      {isInView && !hasError && (
        <img
          {...props}
          src={optimizedSrc}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={(e) => {
            // ImgBB can return its 180px service-unavailable graphic with HTTP 200.
            // Restrict detection to the six URLs verified during this incident.
            const unavailableFiles = ['07259d3e0a61.png', 'b4d7a7e6f505.png', '94ca8d84b173.png', 'b6061f4725fb.png', 'd1be0639369e.png', '0638e3942cc9.jpg'];
            const image = e.currentTarget;
            const url = new URL(image.currentSrc || image.src, window.location.href);
            if (url.hostname === 'i.ibb.co' && image.naturalWidth === 180 && image.naturalHeight === 180 && unavailableFiles.includes(url.pathname.split('/').pop() || '')) {
              setHasError(true);
              setIsLoaded(true);
              return;
            }
            setIsLoaded(true);
            if (onLoad) onLoad(e);
          }}
          onError={(e) => {
            if (!usingFallback && fallbackSrc && optimizedSrc !== fallbackSrc) {
              setUsingFallback(true);
            } else {
              setHasError(true);
              setIsLoaded(true);
            }
            if (onError) onError(e);
          }}
          className={`w-full h-full object-cover transition-opacity duration-500 ease-out ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          } ${imgClassName}`}
        />
      )}
    </div>
  );
}

export default OptimizedImage;
