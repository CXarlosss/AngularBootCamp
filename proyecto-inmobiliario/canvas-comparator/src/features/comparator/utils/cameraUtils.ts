import type { CanvasCardState, CanvasNote, ViewportState } from '../types/canvas';

export function calculateFitToView(
  cards: CanvasCardState[],
  notes: CanvasNote[],
  windowWidth: number,
  windowHeight: number,
  padding: number = 100
): ViewportState | null {
  if (cards.length === 0 && notes.length === 0) return null;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  // Asumimos tamaños por defecto si no existen
  const CARD_WIDTH = 320;
  const CARD_HEIGHT = 480;
  const NOTE_WIDTH = 220;
  const NOTE_HEIGHT = 160;

  cards.forEach(card => {
    const w = card.width || CARD_WIDTH;
    const h = card.height || CARD_HEIGHT;
    minX = Math.min(minX, card.x);
    maxX = Math.max(maxX, card.x + w);
    minY = Math.min(minY, card.y);
    maxY = Math.max(maxY, card.y + h);
  });

  notes.forEach(note => {
    minX = Math.min(minX, note.x);
    maxX = Math.max(maxX, note.x + NOTE_WIDTH);
    minY = Math.min(minY, note.y);
    maxY = Math.max(maxY, note.y + NOTE_HEIGHT);
  });

  const contentWidth = maxX - minX;
  const contentHeight = maxY - minY;

  // Si el contenido es 0x0, retornamos algo seguro
  if (contentWidth <= 0 || contentHeight <= 0) return null;

  // Calculamos la escala requerida para encajar en la ventana (con padding)
  const scaleX = (windowWidth - padding * 2) / contentWidth;
  const scaleY = (windowHeight - padding * 2) / contentHeight;
  
  // Usamos la escala menor para asegurarnos de que todo quepa
  let stageScale = Math.min(scaleX, scaleY);
  
  // Límites para evitar zooms extremos
  stageScale = Math.max(0.2, Math.min(stageScale, 1.5));

  // Calculamos el punto central del contenido
  const centerX = minX + contentWidth / 2;
  const centerY = minY + contentHeight / 2;

  // Ajustamos stageX y stageY para centrar ese contenido en el viewport actual
  const stageX = (windowWidth / 2) - (centerX * stageScale);
  const stageY = (windowHeight / 2) - (centerY * stageScale);

  return { stageScale, stageX, stageY };
}
