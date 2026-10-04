import { useEffect, useState, useRef, RefObject } from 'react';

type LazyCallback = () => void;

class GlobalImageObserver {
  private observer: IntersectionObserver | null = null;
  private elementsMap = new WeakMap<Element, LazyCallback>();
  private rootMargin: string;
  private threshold: number;

  constructor(rootMargin = '250px', threshold = 0.01) {
    this.rootMargin = rootMargin;
    this.threshold = threshold;
    this.initObserver();
  }

  private initObserver() {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      return;
    }

    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting || entry.intersectionRatio > 0) {
            const el = entry.target;
            const callback = this.elementsMap.get(el);
            if (callback) {
              callback();
              this.unobserve(el);
            }
          }
        });
      },
      {
        root: null, // viewport padrão
        rootMargin: this.rootMargin, // Pre-carrega 250px antes de entrar na tela
        threshold: this.threshold
      }
    );
  }

  public observe(element: Element, callback: LazyCallback) {
    if (!this.observer) {
      // Se IntersectionObserver não existir no ambiente, executa imediatamente
      callback();
      return;
    }

    this.elementsMap.set(element, callback);
    this.observer.observe(element);
  }

  public unobserve(element: Element) {
    if (this.observer) {
      this.observer.unobserve(element);
    }
    this.elementsMap.delete(element);
  }

  public disconnect() {
    if (this.observer) {
      this.observer.disconnect();
    }
  }
}

// Singleton global compartilhado para máxima performance e economia de recursos
export const globalImageObserver = new GlobalImageObserver('250px', 0.01);

/**
 * Hook do React para Lazy Loading com Intersection Observer
 * Permite que componentes React saibam exatamente quando renderizar ou disparar o carregamento da imagem
 */
export function useLazyImage(
  targetRef: RefObject<Element | null>,
  options: { priority?: boolean; rootMargin?: string } = {}
) {
  const { priority = false } = options;
  const [isInView, setIsInView] = useState(priority);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (priority || isInView) {
      setIsInView(true);
      return;
    }

    const element = targetRef.current;
    if (!element) return;

    globalImageObserver.observe(element, () => {
      setIsInView(true);
    });

    return () => {
      if (element) {
        globalImageObserver.unobserve(element);
      }
    };
  }, [priority, targetRef, isInView]);

  return {
    isInView: priority || isInView,
    isLoaded,
    hasError,
    onLoad: () => setIsLoaded(true),
    onError: () => setHasError(true)
  };
}

/**
 * Inicializador Global de Lazy Loading para qualquer tag <img> com [data-src] ou [loading="lazy"] no DOM.
 * Monitora o documento dinamicamente com MutationObserver para novos nós inseridos.
 */
export function setupGlobalImageObserver() {
  if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
    return;
  }

  const domImageObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting || entry.intersectionRatio > 0) {
          const img = entry.target as HTMLImageElement;
          const dataSrc = img.getAttribute('data-src');

          if (dataSrc) {
            img.src = dataSrc;
            img.removeAttribute('data-src');
            img.classList.add('lazy-loaded');
          }

          observer.unobserve(img);
        }
      });
    },
    {
      rootMargin: '250px 0px',
      threshold: 0.01
    }
  );

  const observeImages = (root: ParentNode = document) => {
    const images = root.querySelectorAll<HTMLImageElement>('img[data-src]');
    images.forEach((img) => {
      domImageObserver.observe(img);
    });
  };

  // Observa imagens já existentes
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => observeImages());
  } else {
    observeImages();
  }

  // Monitora imagens adicionadas dinamicamente via React / DOM updates
  if ('MutationObserver' in window) {
    const mutationObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === 1) {
            const el = node as HTMLElement;
            if (el.tagName === 'IMG' && el.hasAttribute('data-src')) {
              domImageObserver.observe(el as HTMLImageElement);
            } else if (el.querySelectorAll) {
              observeImages(el);
            }
          }
        });
      });
    });

    mutationObserver.observe(document.body || document.documentElement, {
      childList: true,
      subtree: true
    });
  }
}
