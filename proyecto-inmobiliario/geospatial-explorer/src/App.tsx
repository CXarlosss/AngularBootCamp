import { useState } from 'react';
import './index.css';
import { NuqsAdapter } from 'nuqs/adapters/react-router';
import { Map } from './components/Map';
import { Sidebar } from './components/Sidebar';
import { PropertySlideOver } from './components/PropertySlideOver';
import { MapHUD } from './components/MapHUD';
import { Layers } from 'lucide-react';

import { Menu } from 'lucide-react';

function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <NuqsAdapter>
      <div className="h-screen w-screen flex overflow-hidden bg-background relative">
        <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
        
        <main className="flex-1 relative h-full w-full">
          <Map />
          <MapHUD />
          
          <div className="absolute top-4 left-4 z-10 flex gap-2">
            {/* Mobile Sidebar Toggle */}
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="md:hidden flex items-center justify-center p-2 rounded-lg bg-slate-900/90 text-white shadow-lg backdrop-blur border border-slate-700"
            >
              <Menu size={20} />
            </button>
          </div>
        </main>
        
        <PropertySlideOver />
        
        {/* Mobile Overlay */}
        {isSidebarOpen && (
          <div 
            className="fixed inset-0 bg-black/50 z-30 md:hidden backdrop-blur-sm"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}
      </div>
    </NuqsAdapter>
  );
}

export default App;
