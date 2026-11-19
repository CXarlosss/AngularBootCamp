import React from 'react';
import { Layer, Shape } from 'react-konva';
import { useCanvasStore } from '../store/useCanvasStore';

const GRID_SPACING = 36;
const DOT_RADIUS = 1.2;

export const InfiniteDotGrid: React.FC = () => {
  const viewport = useCanvasStore((state) => state.viewport);

  return (
    <Layer listening={false}>
      <Shape
        sceneFunc={(context) => {
          const { stageScale, stageX, stageY } = viewport;
          const width = window.innerWidth;
          const height = window.innerHeight;

          // Desvanecer puntos si el zoom se aleja mucho
          const alpha = Math.max(0, Math.min(0.28, (stageScale - 0.25) * 0.4));
          if (alpha <= 0.01) return;

          context.fillStyle = `rgba(148, 163, 184, ${alpha})`;

          // Calcular el cuadrante visible en coordenadas mundiales
          const startX = Math.floor((-stageX / stageScale) / GRID_SPACING) * GRID_SPACING;
          const endX = startX + (width / stageScale) + GRID_SPACING;
          const startY = Math.floor((-stageY / stageScale) / GRID_SPACING) * GRID_SPACING;
          const endY = startY + (height / stageScale) + GRID_SPACING;

          context.beginPath();
          for (let x = startX; x <= endX; x += GRID_SPACING) {
            for (let y = startY; y <= endY; y += GRID_SPACING) {
              context.moveTo(x + DOT_RADIUS, y);
              context.arc(x, y, DOT_RADIUS, 0, Math.PI * 2, true);
            }
          }
          context.fill();
        }}
      />
    </Layer>
  );
};
