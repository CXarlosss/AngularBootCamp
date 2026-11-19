import React, { useRef } from 'react';
import { Group, Rect, Text } from 'react-konva';
import { Html } from 'react-konva-utils';
import Konva from 'konva';
import { useCanvasStore } from '../store/useCanvasStore';
import type { CanvasNote } from '../types/canvas';

const NOTE_WIDTH = 220;
const NOTE_HEIGHT = 160;

export interface StickyNoteProps {
  note: CanvasNote;
}

export const StickyNote: React.FC<StickyNoteProps> = ({ note }) => {
  const { updateNotePosition, updateNoteText, deleteNote, bringToFront, setSelectedId, presentationMode } = useCanvasStore();
  const groupRef = useRef<Konva.Group>(null);

  const handleDragStart = (e: Konva.KonvaEventObject<DragEvent>) => {
    bringToFront(note.id, 'note');
    if (!presentationMode) setSelectedId(note.id);
    e.target.to({
      scaleX: 1.04,
      scaleY: 1.04,
      rotation: -1.5,
      duration: 0.15,
      easing: Konva.Easings.EaseIn,
    });
  };

  const handleDragEnd = (e: Konva.KonvaEventObject<DragEvent>) => {
    const node = e.target;
    node.to({
      scaleX: 1,
      scaleY: 1,
      rotation: 0,
      duration: 0.25,
      easing: Konva.Easings.ElasticEaseOut,
    });
    updateNotePosition(note.id, node.x(), node.y());
  };

  return (
    <Group
      ref={groupRef}
      x={note.x}
      y={note.y}
      width={NOTE_WIDTH}
      height={NOTE_HEIGHT}
      draggable={!presentationMode}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onClick={() => { if (!presentationMode) setSelectedId(note.id); }}
      onTap={() => { if (!presentationMode) setSelectedId(note.id); }}
    >
      {/* Fondo Ámbar Dark Glassmorphic */}
      <Rect
        width={NOTE_WIDTH}
        height={NOTE_HEIGHT}
        cornerRadius={12}
        fill="#1e180e"
        stroke="#f59e0b"
        strokeWidth={1.2}
        shadowColor="#f59e0b"
        shadowBlur={18}
        shadowOpacity={0.25}
        shadowOffset={{ x: 0, y: 8 }}
      />

      {/* Cabecera / Barra de arrastre de la nota */}
      <Rect
        width={NOTE_WIDTH}
        height={26}
        cornerRadius={[12, 12, 0, 0]}
        fill="rgba(245, 158, 11, 0.12)"
      />
      <Text
        text="MEMO INVERSOR"
        x={12}
        y={8}
        fontSize={9}
        fontStyle="bold"
        fontFamily="'JetBrains Mono', monospace"
        fill="#fbbf24"
        listening={false}
      />

      {/* Botón de cierre */}
      {!presentationMode && (
        <Group
          x={NOTE_WIDTH - 22}
          y={5}
          onClick={(e) => {
            e.cancelBubble = true;
            deleteNote(note.id);
          }}
          onTap={(e) => {
            e.cancelBubble = true;
            deleteNote(note.id);
          }}
        >
          <Rect width={16} height={16} cornerRadius={4} fill="rgba(255,255,255,0.05)" />
          <Text text="×" x={4} y={1} fontSize={13} fill="#94a3b8" />
        </Group>
      )}

      {/* Editor HTML integrado */}
      <Html
        groupProps={{ x: 10, y: 34 }}
        divProps={{ style: { pointerEvents: presentationMode ? 'none' : 'auto' } }}
      >
        <textarea
          value={note.text}
          onChange={(e) => updateNoteText(note.id, e.target.value)}
          placeholder="Escribe tesis de inversión, CAPEX estimado, caveats..."
          className="h-[110px] w-[200px] resize-none bg-transparent font-sans text-xs text-amber-100/90 placeholder-amber-200/30 outline-none focus:ring-0 selection:bg-amber-500/30 overflow-hidden"
          spellCheck={false}
          readOnly={presentationMode}
        />
      </Html>
    </Group>
  );
};
