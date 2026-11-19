export interface CanvasCardState {
  id: string;
  propertyId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isDragging: boolean;
  zIndex: number;
  customMortgage?: number;
}

export type NoteColor = 'yellow' | 'blue' | 'green';

export interface CanvasNote {
  id: string;
  text: string;
  x: number;
  y: number;
  color: NoteColor;
  author: string;
  createdAt: number;
  zIndex?: number;
}

export interface OverlayModeState {
  active: boolean;
  splitPosition: number; // 0 to 100 percentage
  opacity: number;
}

export interface ViewportState {
  stageScale: number;
  stageX: number;
  stageY: number;
}
