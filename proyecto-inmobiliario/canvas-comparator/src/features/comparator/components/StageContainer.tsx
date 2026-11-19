import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Stage, Layer } from 'react-konva';
import type Konva from 'konva';
import { useCanvasStore } from '../store/useCanvasStore';
import { InfiniteDotGrid } from './InfiniteDotGrid';
import { ComparisonBezierConnector } from './ComparisonBezierConnector';

interface StageContainerProps {
  children?: React.ReactNode;
  stageRef: React.RefObject<Konva.Stage | null>;
}

const SCALE_FACTOR = 1.08;
const MIN_SCALE = 0.4;
const MAX_SCALE = 2.5;

export const StageContainer: React.FC<StageContainerProps> = ({ children, stageRef }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: window.innerWidth, height: window.innerHeight });

  const { viewport, setViewport, cards, presentationMode } = useCanvasStore();

  // Ajuste reactivo al tamaño de ventana / contenedor
  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.offsetWidth,
          height: containerRef.current.offsetHeight,
        });
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Zoom suave hacia la posición del cursor (Mouse Wheel) o Pan
  const handleWheel = useCallback(
    (e: Konva.KonvaEventObject<WheelEvent>) => {
      if (presentationMode) return;
      e.evt.preventDefault();
      const stage = stageRef.current;
      if (!stage) return;

      const isZoom = e.evt.ctrlKey || e.evt.metaKey;

      if (!isZoom) {
        // Pan vertical/horizontal con el wheel normal
        const dx = e.evt.shiftKey ? e.evt.deltaY : e.evt.deltaX;
        const dy = e.evt.shiftKey ? 0 : e.evt.deltaY;
        
        setViewport({
          stageScale: viewport.stageScale,
          stageX: stage.x() - dx,
          stageY: stage.y() - dy,
        });
        return;
      }

      // Zoom
      const oldScale = stage.scaleX();
      const pointer = stage.getPointerPosition();
      if (!pointer) return;

      const mousePointTo = {
        x: (pointer.x - stage.x()) / oldScale,
        y: (pointer.y - stage.y()) / oldScale,
      };

      const direction = e.evt.deltaY < 0 ? 1 : -1;
      const newScale = direction > 0 ? oldScale * SCALE_FACTOR : oldScale / SCALE_FACTOR;
      const clampedScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, newScale));

      const newPos = {
        x: pointer.x - mousePointTo.x * clampedScale,
        y: pointer.y - mousePointTo.y * clampedScale,
      };

      setViewport({
        stageScale: clampedScale,
        stageX: newPos.x,
        stageY: newPos.y,
      });
    },
    [stageRef, setViewport, viewport.stageScale, presentationMode]
  );

  const handleDragEnd = useCallback(
    (e: Konva.KonvaEventObject<DragEvent>) => {
      if (e.target === stageRef.current) {
        setViewport({
          stageScale: viewport.stageScale,
          stageX: e.target.x(),
          stageY: e.target.y(),
        });
      }
    },
    [stageRef, setViewport, viewport.stageScale]
  );

  const [cardA, cardB] = cards;

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-[calc(100vh-64px)] bg-[#0a0d14] overflow-hidden select-none ${presentationMode ? '' : 'cursor-grab active:cursor-grabbing'}`}
    >
      <Stage
        ref={stageRef as React.LegacyRef<Konva.Stage>}
        width={dimensions.width}
        height={dimensions.height}
        x={viewport.stageX}
        y={viewport.stageY}
        scaleX={viewport.stageScale}
        scaleY={viewport.stageScale}
        draggable={!presentationMode}
        onWheel={handleWheel}
        onDragEnd={handleDragEnd}
        dragBoundFunc={(pos) => pos}
        onDragStart={(e) => {
          if (e.target !== stageRef.current) {
            e.target.stopDrag();
          }
        }}
      >
        {/* Capa 0: Fondo matemático procedural */}
        <InfiniteDotGrid />

        {/* Capa 1: Cables conectores */}
        <Layer listening={false}>
          {cardA && cardB && (
            <ComparisonBezierConnector
              cardA={cardA}
              cardB={cardB}
              cardAId={cardA.id}
            />
          )}
        </Layer>

        {/* Capa 2: Capa de Negocio (Tarjetas, Notas, Overlay) */}
        <Layer listening={true} id="grid-background-layer">
          {children}
        </Layer>
      </Stage>
    </div>
  );
};
