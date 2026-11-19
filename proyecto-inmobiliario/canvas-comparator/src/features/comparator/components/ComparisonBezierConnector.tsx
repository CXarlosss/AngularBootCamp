import React, { useEffect, useRef } from 'react';
import { Shape } from 'react-konva';
import Konva from 'konva';

interface ComparisonBezierConnectorProps {
  cardA: { x: number; y: number; width: number; height: number };
  cardB: { x: number; y: number; width: number; height: number };
  winnerId?: string | null;
  cardAId: string;
}

export const ComparisonBezierConnector: React.FC<ComparisonBezierConnectorProps> = ({
  cardA,
  cardB,
  winnerId,
}) => {
  const shapeRef = useRef<Konva.Shape>(null);

  // Determinar los puntos de anclaje (borde derecho de la que está a la izq, borde izq de la otra)
  const isALeft = cardA.x < cardB.x;
  const fromX = isALeft ? cardA.x + cardA.width : cardA.x;
  const fromY = cardA.y + cardA.height / 2;
  const toX = isALeft ? cardB.x : cardB.x + cardB.width;
  const toY = cardB.y + cardB.height / 2;

  const dx = Math.abs(toX - fromX) * 0.55;
  const cp1x = isALeft ? fromX + dx : fromX - dx;
  const cp2x = isALeft ? toX - dx : toX + dx;

  // Animación continua del flujo de datos usando Konva.Animation (GPU)
  useEffect(() => {
    const shape = shapeRef.current;
    if (!shape) return;

    let offset = 0;
    const anim = new Konva.Animation((frame) => {
      if (!frame) return;
      // Dirección del flujo hacia la ganadora (o genérico si no hay)
      offset -= (frame.timeDiff / 1000) * 35;
      shape.dashOffset(offset);
    }, shape.getLayer());

    anim.start();
    return () => {
      anim.stop();
    };
  }, [winnerId]);

  const hasWinner = Boolean(winnerId);
  const strokeColor = hasWinner ? '#10b981' : '#3b82f6';

  return (
    <Shape
      ref={shapeRef}
      listening={false}
      stroke={strokeColor}
      strokeWidth={2}
      dash={[8, 6]}
      shadowColor={hasWinner ? '#10b981' : '#38bdf8'}
      shadowBlur={hasWinner ? 16 : 8}
      shadowOpacity={0.8}
      sceneFunc={(context, shape) => {
        context.beginPath();
        context.moveTo(fromX, fromY);
        context.bezierCurveTo(cp1x, fromY, cp2x, toY, toX, toY);
        context.fillStrokeShape(shape);
      }}
    />
  );
};
