import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Search, Calculator, Layers, Activity, Hammer, Home, MapPin, Building, X } from 'lucide-react';
import { useGlobalSuiteStore } from '../../store/useGlobalSuiteStore';
import { properties as MOCK_PROPERTIES } from '../../../../shared/src/data/properties';
import type { Property } from '../../../../shared/src/types/property'; // Type import

const NAV_ITEMS = [
  { id: 'mortgage', path: '/mortgage', label: 'Simulador Hipotecario', icon: Calculator, type: 'Módulo' },
  { id: 'comparator', path: '/comparator', label: 'Canvas Comparator', icon: Layers, type: 'Módulo' },
  { id: 'rei', path: '/rei', label: 'Dashboard REI', icon: Activity, type: 'Módulo' },
  { id: 'planner', path: '/planner', label: 'Planificador de Reformas', icon: Hammer, type: 'Módulo' },
];

export const CommandPalette: React.FC = () => {
  const { isCommandPaletteOpen, closeCommandPalette } = useGlobalSuiteStore();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  // Reset state when opened
  useEffect(() => {
    if (isCommandPaletteOpen) {
      setQuery('');
      setSelectedIndex(0);
      // Focus after render
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isCommandPaletteOpen]);

  // Handle global Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        useGlobalSuiteStore.getState().toggleCommandPalette();
      }
      if (e.key === 'Escape') {
        useGlobalSuiteStore.getState().closeCommandPalette();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (!isCommandPaletteOpen) return null;

  const filteredNav = NAV_ITEMS.filter(item => 
    item.label.toLowerCase().includes(query.toLowerCase()) || 
    item.path.toLowerCase().includes(query.toLowerCase())
  );

  const filteredProperties = MOCK_PROPERTIES.filter(prop => 
    prop.title.toLowerCase().includes(query.toLowerCase()) ||
    prop.district.toLowerCase().includes(query.toLowerCase()) ||
    prop.city.toLowerCase().includes(query.toLowerCase())
  );

  const totalResults = [...filteredNav, ...filteredProperties];

  const handleSelect = (index: number) => {
    const item = totalResults[index];
    if (!item) return;

    if ('path' in item) {
      // It's a navigation module
      navigate(item.path);
    } else {
      // It's a property
      if (location.pathname === '/comparator') {
        // Enviar al canvas
        window.dispatchEvent(new CustomEvent('add-property-to-canvas', { detail: item }));
      } else {
        // Enviar al simulador
        window.dispatchEvent(new CustomEvent('open-mortgage-simulator', { detail: item }));
      }
    }
    closeCommandPalette();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < totalResults.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : prev));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleSelect(selectedIndex);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh]">
      <div 
        className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity"
        onClick={closeCommandPalette}
      />
      
      <div 
        className="relative w-full max-w-2xl bg-slate-900 border border-slate-700 shadow-2xl rounded-xl overflow-hidden flex flex-col max-h-[70vh] animate-in fade-in zoom-in-95 duration-200"
      >
        <div className="flex items-center px-4 border-b border-slate-800">
          <Search size={20} className="text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            className="flex-1 bg-transparent border-0 py-4 px-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-0 text-lg"
            placeholder="Buscar módulos, propiedades o acciones..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
          />
          <button 
            onClick={closeCommandPalette}
            className="p-1 hover:bg-slate-800 rounded-md text-slate-400 hover:text-slate-200"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
          {totalResults.length === 0 ? (
            <div className="py-14 text-center text-sm text-slate-500">
              No se encontraron resultados para "{query}"
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {filteredNav.length > 0 && (
                <div className="px-2 py-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Módulos
                </div>
              )}
              {filteredNav.map((item, idx) => {
                const isSelected = idx === selectedIndex;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelect(idx)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`flex items-center gap-3 px-3 py-3 w-full text-left rounded-lg transition-colors ${
                      isSelected ? 'bg-indigo-500/20 text-indigo-100' : 'text-slate-300 hover:bg-slate-800/50'
                    }`}
                  >
                    <div className={`p-1.5 rounded-md ${isSelected ? 'bg-indigo-500/30 text-indigo-400' : 'bg-slate-800 text-slate-400'}`}>
                      <item.icon size={16} />
                    </div>
                    <span className="font-medium">{item.label}</span>
                    <span className="ml-auto text-xs text-slate-500">Ir a módulo</span>
                  </button>
                );
              })}

              {filteredProperties.length > 0 && (
                <div className="px-2 py-1.5 mt-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Propiedades
                </div>
              )}
              {filteredProperties.map((prop, idx) => {
                const actualIndex = idx + filteredNav.length;
                const isSelected = actualIndex === selectedIndex;
                return (
                  <button
                    key={prop.id}
                    onClick={() => handleSelect(actualIndex)}
                    onMouseEnter={() => setSelectedIndex(actualIndex)}
                    className={`flex items-center gap-3 px-3 py-3 w-full text-left rounded-lg transition-colors ${
                      isSelected ? 'bg-emerald-500/20 text-emerald-100' : 'text-slate-300 hover:bg-slate-800/50'
                    }`}
                  >
                    <div className={`p-1.5 rounded-md ${isSelected ? 'bg-emerald-500/30 text-emerald-400' : 'bg-slate-800 text-slate-400'}`}>
                      <Home size={16} />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-medium">{prop.title}</span>
                      <span className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                        <MapPin size={10} /> {prop.district}, {prop.city} • <Building size={10} /> {prop.surfaceArea} m²
                      </span>
                    </div>
                    <div className="ml-auto flex flex-col items-end">
                      <span className="text-sm font-semibold text-slate-200">
                        {prop.price.toLocaleString('es-ES')} €
                      </span>
                      <span className="text-xs text-emerald-500">
                        {prop.financials.expectedGrossYield.toFixed(1)}% Yield
                      </span>
                      {isSelected && (
                        <span className="text-[10px] text-slate-400 mt-1 uppercase tracking-wider font-bold">
                          {location.pathname === '/comparator' ? 'Añadir al Canvas ↵' : 'Simular Hipoteca ↵'}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        
        <div className="px-4 py-3 bg-slate-900/50 border-t border-slate-800 text-xs text-slate-500 flex items-center gap-4">
          <span className="flex items-center gap-1"><kbd className="bg-slate-800 px-1.5 py-0.5 rounded text-slate-300 font-sans">↑</kbd> <kbd className="bg-slate-800 px-1.5 py-0.5 rounded text-slate-300 font-sans">↓</kbd> Navegar</span>
          <span className="flex items-center gap-1"><kbd className="bg-slate-800 px-1.5 py-0.5 rounded text-slate-300 font-sans">Enter</kbd> Seleccionar</span>
          <span className="flex items-center gap-1"><kbd className="bg-slate-800 px-1.5 py-0.5 rounded text-slate-300 font-sans">Esc</kbd> Cerrar</span>
        </div>
      </div>
    </div>
  );
};
