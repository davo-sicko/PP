import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import './loco.css';

import { useAuthStore } from './store/authStore';

document.documentElement.dataset.theme = localStorage.getItem('loco-theme') === 'light' ? 'light' : 'dark';

export function Bootstrap() {
  const initializeAuth = useAuthStore((state) => state.initializeAuth);
  React.useEffect(() => { initializeAuth(); }, [initializeAuth]);
  return <App />;
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Bootstrap />
  </React.StrictMode>
);
