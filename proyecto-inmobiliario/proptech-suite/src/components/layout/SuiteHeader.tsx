import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Layers, Activity, Hammer, Calculator, GitBranch, Box, Search, Menu, X } from 'lucide-react';
import { useGlobalSuiteStore } from '../../store/useGlobalSuiteStore';
import { ProjectSelector } from './ProjectSelector';

const NAV_ITEMS = [
  { path: '/mortgage', label: 'Hipoteca', icon: Calculator, badge: 'Finanzas' },
  { path: '/comparator', label: 'Comparador', icon: Layers, badge: 'Canvas 2D' },
  { path: '/rei', label: 'Dashboard REI', icon: Activity, badge: 'Web Workers' },
  { path: '/planner', label: 'Reformas', icon: Hammer, badge: 'D&D' },
];

export const SuiteHeader: React.FC = () => {
  const { openCommandPalette } = useGlobalSuiteStore();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-800 bg-slate-950/80 backdrop-blur-md">
      <div className="flex h-16 items-center px-4 md:px-6">
        
        {/* Mobile Menu Button */}
        <button
          className="mr-3 lg:hidden text-slate-400 hover:text-white transition-colors"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        >
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

        {/* Brand */}
        <NavLink to="/" className="flex items-center gap-2 md:gap-3 mr-4 md:mr-8 group" onClick={() => setIsMobileMenuOpen(false)}>
          <div className="bg-indigo-500/10 p-1.5 md:p-2 rounded-lg border border-indigo-500/20 group-hover:bg-indigo-500/20 transition-colors">
            <Box size={20} className="text-indigo-400 md:w-6 md:h-6" />
          </div>
          <div>
            <h1 className="text-base md:text-lg font-bold text-slate-100 leading-tight">PropTech Lab</h1>
            <p className="hidden md:block text-[10px] text-slate-400 font-mono tracking-widest uppercase">Architecture Suite</p>
          </div>
        </NavLink>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                  isActive 
                    ? 'bg-slate-800/80 text-white shadow-sm' 
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`
              }
            >
              <item.icon size={16} />
              {item.label}
              <span className="ml-1 text-[10px] py-0.5 px-1.5 rounded-full bg-slate-900 border border-slate-700 text-slate-400 font-mono">
                {item.badge}
              </span>
            </NavLink>
          ))}
        </nav>

        {/* Global Context & Search (Right Side) */}
        <div className="ml-auto flex items-center gap-2 md:gap-4">
          <button 
            onClick={openCommandPalette}
            className="flex items-center justify-center lg:justify-start gap-2 p-2 lg:px-3 lg:py-1.5 bg-slate-900 border border-slate-700/50 hover:bg-slate-800 rounded-md text-slate-400 transition-colors"
          >
            <Search size={16} className="md:w-[14px] md:h-[14px]" />
            <span className="hidden lg:inline text-xs font-medium mr-4">Buscar...</span>
            <kbd className="hidden lg:inline text-[10px] px-1.5 py-0.5 rounded bg-slate-800 font-sans border border-slate-700 text-slate-300">
              {navigator.platform.includes('Mac') ? '⌘K' : 'Ctrl+K'}
            </kbd>
          </button>

          <ProjectSelector />

          <a 
            href="#"
            className="hidden md:block text-slate-400 hover:text-white transition-colors ml-2"
            title="Ver Arquitectura en GitHub"
          >
            <GitBranch size={20} />
          </a>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="lg:hidden absolute top-16 left-0 w-full h-[calc(100vh-64px)] bg-slate-950/95 backdrop-blur-xl border-t border-slate-800/50 z-40 p-4">
          <nav className="flex flex-col gap-2">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setIsMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium transition-all ${
                    isActive 
                      ? 'bg-slate-800/80 text-white shadow-sm border border-slate-700/50' 
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/30'
                  }`
                }
              >
                <div className="bg-slate-900 p-2 rounded-lg text-indigo-400">
                  <item.icon size={20} />
                </div>
                {item.label}
                <span className="ml-auto text-[10px] py-1 px-2 rounded-full bg-slate-900 border border-slate-700 text-slate-400 font-mono">
                  {item.badge}
                </span>
              </NavLink>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
};
