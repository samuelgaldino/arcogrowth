import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { setupGlobalImageObserver } from './utils/intersectionObserver';

// Inicializa o observador global de imagens com Intersection Observer
setupGlobalImageObserver();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
