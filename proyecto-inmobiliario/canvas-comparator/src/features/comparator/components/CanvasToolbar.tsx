import React from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  StickyNote as StickyIcon,
  Layers,
  Download,
  ArrowLeftRight,
  FileText,
  Calculator,
  Presentation
} from 'lucide-react';
import { useCanvasStore } from '../store/useCanvasStore';
import { useComparatorParams } from '../hooks/useComparatorParams';
import { calculateFitToView } from '../utils/cameraUtils';

export const CanvasToolbar: React.FC = () => {
  const { 
    overlayMode, 
    toggleOverlayMode, 
    addNote, 
    viewport,
    setViewport,
    selectedId,
    cards,
    notes,
    presentationMode,
    setPresentationMode
  } = useCanvasStore();
  const { swapProperties } = useComparatorParams();

  if (presentationMode) return null;

  const handleZoom = (factor: number) => {
    const newScale = Math.max(0.2, Math.min(3.0, viewport.stageScale * factor));
    // Zoom centrado
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;

    const mousePointTo = {
      x: (cx - viewport.stageX) / viewport.stageScale,
      y: (cy - viewport.stageY) / viewport.stageScale,
    };

    const newPos = {
      x: cx - mousePointTo.x * newScale,
      y: cy - mousePointTo.y * newScale,
    };

    setViewport({ stageScale: newScale, stageX: newPos.x, stageY: newPos.y });
  };

  const handleResetZoom = () => {
    setViewport({ stageScale: 1, stageX: 0, stageY: 0 });
  };

  const handleCreateNote = () => {
    const spawnX = -viewport.stageX / viewport.stageScale + (window.innerWidth / (2 * viewport.stageScale)) - 110;
    const spawnY = -viewport.stageY / viewport.stageScale + (window.innerHeight / (2 * viewport.stageScale)) - 80;

    addNote({
      id: `note-${Date.now()}`,
      x: spawnX,
      y: spawnY,
      text: '',
      color: 'yellow',
      author: 'Investor',
      createdAt: Date.now()
    });
  };

  const handleSimulateMortgage = () => {
    let path = '/mortgage';
    
    // Si hay una tarjeta seleccionada, usamos su ID. Si no, usamos el ID de la primera tarjeta del canvas (si hay).
    let propIdToSimulate = null;
    
    if (selectedId) {
      const card = cards.find(c => c.id === selectedId);
      if (card) propIdToSimulate = card.property.id;
    } 
    
    if (!propIdToSimulate && cards.length > 0) {
      propIdToSimulate = cards[0].property.id;
    }

    if (propIdToSimulate) {
      path += `?propertyId=${propIdToSimulate}`;
    }

    window.dispatchEvent(new CustomEvent('proptech-navigate', { detail: { path } }));
  };

  const handleExportPNG = () => {
    window.dispatchEvent(new CustomEvent('export-canvas-png'));
  };

  const handleExportPDF = () => {
    window.dispatchEvent(new CustomEvent('export-canvas-pdf'));
  };

  const handlePresentationMode = () => {
    // Calcular Fit-to-View para centrar todo el contenido
    const newViewport = calculateFitToView(cards, notes, window.innerWidth, window.innerHeight, 100);
    if (newViewport) {
      setViewport(newViewport);
    }
    // Entrar en modo lectura
    setPresentationMode(true);
  };

  const zoomPercent = Math.round(viewport.stageScale * 100);

  return (
    <div className="absolute top-2 md:top-6 left-1/2 z-40 -translate-x-1/2 flex flex-wrap md:flex-nowrap justify-center items-center gap-1 md:gap-1.5 rounded-xl md:rounded-2xl border border-slate-800/80 bg-[#0d121c]/90 p-1 md:p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.6)] backdrop-blur-2xl w-[95%] md:w-auto">
      
      {/* Swap Properties */}
      <div className="flex items-center gap-0.5 border-r border-slate-800/80 pr-1 md:pr-1.5">
        <button
          onClick={swapProperties}
          title="Intercambiar Propiedades"
          className="rounded-lg p-1.5 md:p-2 text-slate-400 hover:bg-slate-800/60 hover:text-slate-200 active:scale-95 transition-all"
        >
          <ArrowLeftRight className="h-4 w-4 md:h-4 md:w-4" />
        </button>
      </div>

      {/* Controles de Vista / Zoom */}
      <div className="flex items-center gap-0.5 md:gap-1 border-r border-slate-800/80 pr-1 md:pr-1.5 pl-0.5">
        <button
          onClick={() => handleZoom(0.85)}
          title="Zoom Out"
          className="rounded-lg p-1.5 md:p-2 text-slate-400 hover:bg-slate-800/60 hover:text-slate-200 active:scale-95 transition-all"
        >
          <ZoomOut className="h-4 w-4" />
        </button>

        <button
          onClick={handleResetZoom}
          title="Reset Zoom (100%)"
          className="min-w-[48px] md:min-w-[56px] rounded-lg px-1 md:px-2 py-1.5 font-mono text-[10px] md:text-xs font-semibold text-slate-300 hover:bg-slate-800/60 transition-all"
        >
          {zoomPercent}%
        </button>

        <button
          onClick={() => handleZoom(1.15)}
          title="Zoom In"
          className="rounded-lg p-1.5 md:p-2 text-slate-400 hover:bg-slate-800/60 hover:text-slate-200 active:scale-95 transition-all"
        >
          <ZoomIn className="h-4 w-4" />
        </button>

        <button
          onClick={handleResetZoom}
          title="Centrar Canvas"
          className="hidden md:block rounded-lg p-1.5 md:p-2 text-slate-400 hover:bg-slate-800/60 hover:text-slate-200 active:scale-95 transition-all"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
      </div>

      {/* Herramientas Interactivas */}
      <div className="flex items-center gap-1 border-r-0 md:border-r border-slate-800/80 pr-1 pl-0.5">
        <button
          onClick={handleSimulateMortgage}
          title="Simular Hipoteca"
          className="flex items-center gap-1.5 md:gap-2 rounded-lg md:rounded-xl border border-indigo-500/20 bg-indigo-500/10 px-2 md:px-3 py-1.5 font-sans text-xs font-medium text-indigo-300 hover:bg-indigo-500/20 active:scale-95 transition-all shadow-[0_0_15px_rgba(99,102,241,0.1)]"
        >
          <Calculator className="h-3.5 w-3.5 text-indigo-400" />
          <span className="hidden md:inline">Hipotecar</span>
        </button>

        <button
          onClick={handleCreateNote}
          className="flex items-center gap-1.5 md:gap-2 rounded-lg md:rounded-xl border border-amber-500/20 bg-amber-500/10 px-2 md:px-3 py-1.5 font-sans text-xs font-medium text-amber-300 hover:bg-amber-500/20 active:scale-95 transition-all shadow-[0_0_15px_rgba(245,158,11,0.1)]"
        >
          <StickyIcon className="h-3.5 w-3.5 text-amber-400" />
          <span className="hidden md:inline">Memo</span>
        </button>

        <button
          onClick={() => toggleOverlayMode(!overlayMode.active)}
          className={`flex items-center gap-1.5 md:gap-2 rounded-lg md:rounded-xl border px-2 md:px-3 py-1.5 font-sans text-xs font-medium transition-all active:scale-95 ${
            overlayMode.active
              ? 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.25)]'
              : 'border-slate-800 bg-slate-800/40 text-slate-400 hover:bg-slate-800/80 hover:text-slate-200'
          }`}
        >
          <Layers className={`h-3.5 w-3.5 ${overlayMode.active ? 'text-emerald-400' : 'text-slate-400'}`} />
          <span className="hidden lg:inline">Planos Reformas</span>
        </button>
      </div>

      {/* Pitch Deck / Presentación */}
      <div className="hidden md:flex items-center gap-1 border-r border-slate-800/80 pr-1.5 pl-0.5">
        <button
          onClick={handlePresentationMode}
          title="Modo Presentación (Pitch Deck)"
          className="flex items-center gap-2 rounded-xl border border-purple-500/40 bg-purple-500/20 px-3 py-1.5 font-sans text-xs font-medium text-purple-300 hover:bg-purple-500/30 active:scale-95 transition-all shadow-[0_0_20px_rgba(168,85,247,0.2)]"
        >
          <Presentation className="h-3.5 w-3.5 text-purple-400" />
          <span>Pitch Deck</span>
        </button>
      </div>

      {/* Exportación */}
      <div className="flex items-center gap-1 pl-0.5">
        <button
          onClick={handleExportPNG}
          title="Exportar análisis a PNG de alta resolución"
          className="hidden sm:flex items-center gap-2 rounded-lg md:rounded-xl border border-slate-700/60 bg-slate-800/50 px-2 md:px-3 py-1.5 font-sans text-xs font-medium text-slate-200 hover:bg-slate-700/60 hover:text-white active:scale-95 transition-all"
        >
          <Download className="h-3.5 w-3.5 text-slate-300" />
          <span className="hidden md:inline">PNG</span>
        </button>
        <button
          onClick={handleExportPDF}
          title="Exportar PDF Report"
          className="flex items-center gap-1.5 md:gap-2 rounded-lg md:rounded-xl border border-emerald-600/60 bg-emerald-600/90 px-2 md:px-3 py-1.5 font-sans text-xs font-medium text-white hover:bg-emerald-500 active:scale-95 transition-all shadow-[0_0_15px_rgba(16,185,129,0.3)]"
        >
          <FileText className="h-3.5 w-3.5 text-white" />
          <span className="hidden sm:inline">PDF</span>
        </button>
      </div>
    </div>
  );
};
