import React, { useRef, useEffect } from 'react';
import { useCanvasStore } from '../store/useCanvasStore';

const MINIMAP_WIDTH = 180;
const MINIMAP_HEIGHT = 110;
const BOUNDS_SIZE = 5000; // Espacio virtual que abarca el radar (-2500 a 2500)

export const CanvasMinimap: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cards = useCanvasStore((state) => state.cards);
  const viewport = useCanvasStore((state) => state.viewport);
  const setViewport = useCanvasStore((state) => state.setViewport);

  const scaleRatio = MINIMAP_WIDTH / BOUNDS_SIZE;

  // Transformar coordenadas de mundo a minimapa
  const toMinimapX = (worldX: number) => (worldX + BOUNDS_SIZE / 2) * scaleRatio;
  const toMinimapY = (worldY: number) => (worldY + BOUNDS_SIZE / 2) * scaleRatio;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, MINIMAP_WIDTH, MINIMAP_HEIGHT);

    // 1. Dibujar tarjetas
    cards.forEach((card) => {
      const mx = toMinimapX(card.x);
      const my = toMinimapY(card.y);
      // Ensure we have a card width and height, or use defaults from the new card layout
      const w = card.width || 340;
      const h = card.height || 680;
      const mw = Math.max(4, w * scaleRatio);
      const mh = Math.max(3, h * scaleRatio);

      // Usar isWinner si está definido, si no, color estándar
      const isWinner = false; // TODO: En el store o recibiendo props podríamos saber si es ganadora
      ctx.fillStyle = isWinner ? '#10b981' : '#475569';
      ctx.beginPath();
      ctx.roundRect(mx, my, mw, mh, 2);
      ctx.fill();
    });

    // 2. Dibujar viewport (cámara actual)
    const viewWorldX = -viewport.stageX / viewport.stageScale;
    const viewWorldY = -viewport.stageY / viewport.stageScale;
    const viewWorldW = window.innerWidth / viewport.stageScale;
    const viewWorldH = window.innerHeight / viewport.stageScale;

    const vx = toMinimapX(viewWorldX);
    const vy = toMinimapY(viewWorldY);
    const vw = viewWorldW * scaleRatio;
    const vh = viewWorldH * scaleRatio;

    // Caja de visión
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(vx, vy, vw, vh);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.fillRect(vx, vy, vw, vh);
  }, [cards, viewport]);

  // Click para teletransportar la cámara
  const handleMinimapClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const targetWorldX = clickX / scaleRatio - BOUNDS_SIZE / 2;
    const targetWorldY = clickY / scaleRatio - BOUNDS_SIZE / 2;

    const newStageX = -(targetWorldX - window.innerWidth / (2 * viewport.stageScale)) * viewport.stageScale;
    const newStageY = -(targetWorldY - window.innerHeight / (2 * viewport.stageScale)) * viewport.stageScale;

    setViewport({ stageScale: viewport.stageScale, stageX: newStageX, stageY: newStageY });
  };

  return (
    <div className="absolute bottom-6 right-6 z-30 rounded-xl border border-slate-800/80 bg-[#0c1017]/70 p-2 shadow-2xl backdrop-blur-xl">
      <div className="mb-1 flex items-center justify-between text-[10px] font-mono tracking-widest text-slate-500 uppercase">
        <span>RADAR VIEW</span>
        <span className="text-emerald-400">{cards.length} ASSETS</span>
      </div>
      <canvas
        ref={canvasRef}
        width={MINIMAP_WIDTH}
        height={MINIMAP_HEIGHT}
        onClick={handleMinimapClick}
        className="cursor-crosshair rounded-lg bg-[#141923]/60 border border-slate-800/40"
      />
    </div>
  );
};
