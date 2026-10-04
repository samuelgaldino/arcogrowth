import React from 'react';

/**
 * Utilitário para otimização e resiliência de URLs de imagem
 */

// Fallbacks padrão de alta confiabilidade
export const FALLBACK_BANNER_URL = 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1440&q=75';
export const FALLBACK_COURSE_URL = 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=640&q=75';

export function getOptimizedImageUrl(
  url: string | null | undefined, 
  options: { width?: number; height?: number; quality?: number; format?: 'webp' | 'auto'; fallback?: string } = {}
): string {
  if (!url || typeof url !== 'string' || !url.trim()) {
    return options.fallback || '';
  }

  const cleanUrl = url.trim();
  const { width = 800, quality = 75, format = 'webp' } = options;

  // Se for imagem do Unsplash, injeta parâmetros de redimensionamento e formato moderno WebP
  if (cleanUrl.includes('images.unsplash.com')) {
    try {
      const urlObj = new URL(cleanUrl);
      urlObj.searchParams.set('auto', 'format');
      urlObj.searchParams.set('fit', 'crop');
      urlObj.searchParams.set('w', width.toString());
      urlObj.searchParams.set('q', quality.toString());
      if (format === 'webp') {
        urlObj.searchParams.set('fm', 'webp');
      }
      return urlObj.toString();
    } catch {
      return cleanUrl;
    }
  }

  return cleanUrl;
}

/**
 * Handler de erro para tags <img>.
 * Evita que imagens quebradas travem a interface, substituindo por fallback seguro.
 */
export function handleImageFallback(
  event: React.SyntheticEvent<HTMLImageElement, Event>,
  fallbackSrc: string = FALLBACK_COURSE_URL
) {
  const target = event.currentTarget;
  // Previne loop infinito caso o fallback também falhe
  if (target.src !== fallbackSrc && fallbackSrc) {
    target.src = fallbackSrc;
  }
}
