import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { AudioSyncProvider } from './context/AudioSyncContext';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AudioSyncProvider>
      <App />
    </AudioSyncProvider>
  </React.StrictMode>
);
