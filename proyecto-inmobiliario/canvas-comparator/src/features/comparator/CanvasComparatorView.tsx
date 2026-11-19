import React, { useRef, useEffect, useMemo } from 'react';
import type Konva from 'konva';
import { useComparatorParams } from './hooks/useComparatorParams';
import { useCanvasStore } from './store/useCanvasStore';
import { properties as allProperties } from '../../../../shared/src/data/properties';
import type { Property } from '../../../../shared/src/types/property';
import { StageContainer } from './components/StageContainer';
import { PropertyCanvasCard } from './components/PropertyCanvasCard';
import { PlanOverlayLayer } from './components/PlanOverlayLayer';
import { StickyNote } from './components/StickyNotesLayer';
import { CanvasToolbar } from './components/CanvasToolbar';
import { CanvasMinimap } from './components/CanvasMinimap';
import { PitchDeckOverlay } from './components/PitchDeckOverlay';
import { jsPDF } from 'jspdf';

// Podemos usar una URL dummy o un logo base64
const LOGO_BASE64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg=='; 

export const exportCanvasToPDF = (
  stage: Konva.Stage,
  title: string = 'Investment Memorandum',
  clientName?: string
) => {
  const dataURL = stage.toDataURL({
    pixelRatio: 2,
    mimeType: 'image/png',
    x: stage.x(),
    y: stage.y(),
    width: stage.width() / stage.scaleX(),
    height: stage.height() / stage.scaleY(),
  });

  const pdf = new jsPDF({
    orientation: 'landscape', // 16:9 aspect ratio target
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 15;

  if (LOGO_BASE64) {
    pdf.addImage(LOGO_BASE64, 'PNG', margin, margin, 10, 10);
  }

  pdf.setFontSize(18);
  pdf.setTextColor(30, 30, 30);
  pdf.text(title, margin + 15, margin + 7);

  pdf.setFontSize(10);
  pdf.setTextColor(120, 120, 120);
  pdf.text(
    `CONFIDENTIAL · ${new Date().toLocaleDateString('en-US', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })}${clientName ? ` · Prepared for: ${clientName}` : ''}`,
    margin,
    margin + 20
  );

  pdf.setDrawColor(200, 200, 200);
  pdf.line(margin, margin + 24, pageWidth - margin, margin + 24);

  const img = new Image();
  img.src = dataURL;

  img.onload = () => {
    const aspectRatio = img.height / img.width;
    const availableWidth = pageWidth - margin * 2;
    const availableHeight = pageHeight - (margin + 32) - margin;

    let finalWidth = availableWidth;
    let finalHeight = finalWidth * aspectRatio;

    if (finalHeight > availableHeight) {
      finalHeight = availableHeight;
      finalWidth = finalHeight / aspectRatio;
    }

    const xPos = (pageWidth - finalWidth) / 2;
    const yPos = margin + 32;

    pdf.addImage(dataURL, 'PNG', xPos, yPos, finalWidth, finalHeight);

    pdf.setFontSize(8);
    pdf.setTextColor(150, 150, 150);
    pdf.text(
      'PropTech Suite · Auto-generated Investment Report',
      pageWidth / 2,
      pageHeight - 10,
      { align: 'center' }
    );

    pdf.save(`investment-memo-${Date.now()}.pdf`);
  };
};

export function CanvasComparatorView() {
  const { leftProperty, rightProperty } = useComparatorParams();
  const stageRef = useRef<Konva.Stage>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { cards, notes, addCard, selectedId, setSelectedId, resetCanvas, presentationMode } = useCanvasStore();

  // Effect 1: Detectar cambio de propiedades y limpiar
  useEffect(() => {
    const currentCards = useCanvasStore.getState().cards;
    const hasLeft = currentCards.some(c => c.propertyId === leftProperty.id);
    const hasRight = currentCards.some(c => c.propertyId === rightProperty.id);
    
    if (currentCards.length > 0 && (!hasLeft || !hasRight)) {
      resetCanvas();
    }
  }, [leftProperty.id, rightProperty.id, resetCanvas]);

  // Effect 2: Crear tarjetas cuando el canvas esté vacío
  useEffect(() => {
    if (!containerRef.current || cards.length > 0) return;

    const observer = new ResizeObserver(entries => {
      // Doble check
      if (useCanvasStore.getState().cards.length > 0) return;
      
      const { width } = entries[0].contentRect;
      const cardWidth = 340;
      const cardHeight = 680;
      
      addCard({
        id: `card-${leftProperty.id}`,
        propertyId: leftProperty.id,
        x: width * 0.25 - cardWidth / 2,
        y: 50,
        width: cardWidth,
        height: cardHeight,
        isDragging: false,
        zIndex: 1
      });
      addCard({
        id: `card-${rightProperty.id}`,
        propertyId: rightProperty.id,
        x: width * 0.75 - cardWidth / 2,
        y: 50,
        width: cardWidth,
        height: cardHeight,
        isDragging: false,
        zIndex: 2
      });
      
      observer.disconnect();
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [cards.length, leftProperty.id, rightProperty.id, addCard]);

  // Manejadores para la exportación
  useEffect(() => {
    const handleExportPNG = () => {
      const stage = stageRef.current;
      if (!stage) return;
      
      const dataURL = stage.toDataURL({
        pixelRatio: 2,
        mimeType: 'image/png',
        x: stage.x(),
        y: stage.y(),
        width: stage.width() / stage.scaleX(),
        height: stage.height() / stage.scaleY(),
      });

      const link = document.createElement('a');
      link.download = `comparativa_${leftProperty.id}_vs_${rightProperty.id}.png`;
      link.href = dataURL;
      link.click();
    };
    
    const handleExportPDF = () => {
      const stage = stageRef.current;
      if (stage) exportCanvasToPDF(stage, 'Investment Memorandum', 'Investment Committee');
    };
    
    const handleSyncMortgageEst = (e: Event) => {
      const customEvent = e as CustomEvent<{ propertyId: string; monthlyPayment: number }>;
      useCanvasStore.getState().updateCardCustomMortgage(customEvent.detail.propertyId, customEvent.detail.monthlyPayment);
    };

    const handleAddProperty = (e: Event) => {
      const customEvent = e as CustomEvent<Property>;
      const property = customEvent.detail;
      const state = useCanvasStore.getState();
      
      // Avoid duplicates
      if (state.cards.some(c => c.propertyId === property.id)) return;
      
      state.addCard({
        id: `card-${property.id}`,
        propertyId: property.id,
        x: 100 + Math.random() * 200,
        y: 100 + Math.random() * 200,
        width: 340,
        height: 680,
        isDragging: false,
        zIndex: state.cards.length + 1
      });
    };
    
    const handleHydrateProject = (e: Event) => {
      const customEvent = e as CustomEvent<any>;
      useCanvasStore.getState().hydrateState(customEvent.detail);
    };
    
    window.addEventListener('export-canvas-png', handleExportPNG);
    window.addEventListener('export-canvas-pdf', handleExportPDF);
    window.addEventListener('sync-mortgage-est', handleSyncMortgageEst);
    window.addEventListener('add-property-to-canvas', handleAddProperty);
    window.addEventListener('proptech-hydrate-project', handleHydrateProject);
    return () => {
      window.removeEventListener('export-canvas-png', handleExportPNG);
      window.removeEventListener('export-canvas-pdf', handleExportPDF);
      window.removeEventListener('sync-mortgage-est', handleSyncMortgageEst);
      window.removeEventListener('add-property-to-canvas', handleAddProperty);
      window.removeEventListener('proptech-hydrate-project', handleHydrateProject);
    };
  }, [leftProperty.id, rightProperty.id]);

  // Unificar cards y notes en un solo array ordenado por z-index
  const allElements = useMemo(() => {
    const elements = [
      ...cards.map(c => ({ type: 'card' as const, data: c, z: c.zIndex || 0 })),
      ...notes.map(n => ({ type: 'note' as const, data: n, z: n.zIndex || 0 }))
    ];
    return elements.sort((a, b) => a.z - b.z);
  }, [cards, notes]);

  return (
    <div ref={containerRef} className="relative w-full h-screen bg-[#0a0d14] font-sans overflow-hidden">
      <CanvasToolbar />
      <PitchDeckOverlay />
      
      <StageContainer stageRef={stageRef}>
        {/* Capa de Superposición de Planos (Before/After) */}
        {!presentationMode && (
          <PlanOverlayLayer 
            leftProperty={leftProperty} 
            rightProperty={rightProperty} 
            x={100}
            y={800} // moved down to fit larger cards
          />
        )}

        {/* Bucle Híbrido: Renderiza tarjetas y notas en el orden estricto de Z-Index */}
        {allElements.map(element => {
          if (element.type === 'card') {
            const card = element.data;
            const prop = allProperties.find(p => p.id === card.propertyId) || leftProperty;
            // Para mantener la comparativa simple, si no es left, lo comparamos con left
            const otherProp = prop.id === leftProperty.id ? rightProperty : leftProperty;
            
            return (
              <PropertyCanvasCard
                key={card.id}
                cardState={card}
                property={prop}
                otherProperty={otherProp}
                isSelected={selectedId === card.id}
                onSelect={setSelectedId}
              />
            );
          } else {
            return <StickyNote key={element.data.id} note={element.data} />;
          }
        })}
        
      </StageContainer>

      {!presentationMode && <CanvasMinimap />}
    </div>
  );
}
