import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { AuthTargetsProvider } from './contexts/AuthTargetsContext.tsx';
import modelsData from './data/models.json';
import './index.css';
import type { AIModel } from './types/model.ts';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <AuthTargetsProvider allModels={modelsData as AIModel[]}>
        <App />
      </AuthTargetsProvider>
    </ErrorBoundary>
  </StrictMode>
);
