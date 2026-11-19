import React, { useState, useEffect } from 'react';
import './index.css';
import { MortgageSimulatorView } from './features/mortgage/components/MortgageSimulatorView';
import { Moon, Sun } from 'lucide-react';

function App() {
  const [isDark, setIsDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  
  // Apply dark mode
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  return (
    <div className="relative min-h-screen bg-slate-950">
      <MortgageSimulatorView />
    </div>
  );
}

export default App;
