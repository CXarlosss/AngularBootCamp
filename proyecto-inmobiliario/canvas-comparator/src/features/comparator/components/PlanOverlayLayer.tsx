import React, { useMemo, useRef, useEffect } from 'react';
import { Group, Image as KonvaImage, Rect, Line, Circle, Text } from 'react-konva';
import useImage from 'use-image';
import type Konva from 'konva';
import { useCanvasStore } from '../store/useCanvasStore';
import type { Property } from '../../../../../shared/src/types/property';

interface PlanOverlayLayerProps {
  leftProperty: Property;
  rightProperty: Property;
  x?: number;
  y?: number;
}

export const PlanOverlayLayer: React.FC<PlanOverlayLayerProps> = ({ 
  leftProperty, 
  rightProperty,
  x = 100, 
  y = 100 
}) => {
  const [position, setPosition] = React.useState({ x, y });
  const { overlayMode, setOverlaySplit } = useCanvasStore();
  const groupRef = useRef<Konva.Group>(null);
  
  // Floor plans or covers
  const [leftImage] = useImage(leftProperty.media.floorPlanSvgUrl || leftProperty.media.coverUrl, 'anonymous');
  const [rightImage] = useImage(rightProperty.media.floorPlanSvgUrl || rightProperty.media.coverUrl, 'anonymous');

  // Overlay dimensions
  const width = 640;
  const height = 420;

  // Calculate X position based on percentage
  const splitX = useMemo(() => {
    return (width * overlayMode.splitPosition) / 100;
  }, [width, overlayMode.splitPosition]);

  useEffect(() => {
    // Cache background to save draw calls
    if (groupRef.current) {
      // We don't cache the entire group because the images and slider change
    }
  }, []);

  if (!overlayMode.active) return null;

  return (
    <Group 
      x={position.x} 
      y={position.y} 
      draggable
      onDragEnd={(e) => {
        // Solo actualizar si el drag fue del grupo principal
        if (e.target === e.currentTarget) {
          setPosition({ x: e.target.x(), y: e.target.y() });
        }
      }}
      ref={groupRef}
    >
      {/* Background Frame (Dark Glassmorphism) */}
      <Rect
        width={width}
        height={height}
        fill="#0f172a"
        stroke="#1e293b"
        strokeWidth={2}
        shadowColor="#000000"
        shadowBlur={30}
        shadowOffset={{ x: 0, y: 15 }}
        shadowOpacity={0.6}
        cornerRadius={12}
        listening={false}
      />

      {/* Right Image (Renovated / After) */}
      <Group 
        clipFunc={(ctx) => {
          ctx.rect(0, 0, width, height);
        }}
        listening={false}
      >
        <KonvaImage
          image={rightImage}
          width={width}
          height={height}
          opacity={overlayMode.opacity}
          cornerRadius={12}
        />
        {/* Label: Renovated */}
        <Rect x={width - 120} y={16} width={100} height={28} fill="rgba(16, 185, 129, 0.2)" cornerRadius={6} />
        <Text x={width - 120} y={16} width={100} height={28} text="RENOVATED" fill="#34d399" fontSize={11} fontStyle="bold" align="center" verticalAlign="middle" fontFamily="'JetBrains Mono', monospace" />
      </Group>

      {/* Left Image (Original / Before) - Clipped by Slider */}
      <Group
        clipFunc={(ctx) => {
          ctx.rect(0, 0, splitX, height);
        }}
        listening={false}
      >
        <KonvaImage
          image={leftImage}
          width={width}
          height={height}
          opacity={overlayMode.opacity}
          cornerRadius={12}
        />
        {/* Label: Original */}
        <Rect x={20} y={16} width={90} height={28} fill="rgba(148, 163, 184, 0.2)" cornerRadius={6} />
        <Text x={20} y={16} width={90} height={28} text="ORIGINAL" fill="#cbd5e1" fontSize={11} fontStyle="bold" align="center" verticalAlign="middle" fontFamily="'JetBrains Mono', monospace" />
      </Group>

      {/* Slider Divider & Handle */}
      <Group
        x={splitX}
        y={0}
        draggable
        dragBoundFunc={(pos) => {
          // Calculate the global coordinates of the parent group
          const parentX = groupRef.current?.absolutePosition().x || 0;
          // Clamp the global X between parent's left and right bounds
          const minX = parentX;
          const maxX = parentX + width;
          const clampedX = Math.max(minX, Math.min(pos.x, maxX));
          return { x: clampedX, y: groupRef.current?.absolutePosition().y || pos.y };
        }}
        onDragMove={(e: Konva.KonvaEventObject<DragEvent>) => {
          e.cancelBubble = true;
          // Calculate relative X
          const newRelativeX = e.target.x();
          // Safety clamp
          const clampedX = Math.max(0, Math.min(width, newRelativeX));
          
          e.target.x(clampedX);
          e.target.y(0);
          
          const newPercentage = (clampedX / width) * 100;
          setOverlaySplit(newPercentage);
        }}
        onMouseEnter={(e) => {
          const container = e.target.getStage()?.container();
          if (container) container.style.cursor = 'ew-resize';
        }}
        onMouseLeave={(e) => {
          const container = e.target.getStage()?.container();
          if (container) container.style.cursor = 'grab';
        }}
      >
        {/* Laser Divider Line */}
        <Line
          points={[0, 0, 0, height]}
          stroke="#10b981"
          strokeWidth={3}
          shadowColor="#10b981"
          shadowBlur={10}
          listening={false}
        />
        
        {/* Glassmorphic Circular Handle */}
        <Group y={height / 2}>
          <Circle
            radius={20}
            fill="rgba(15, 23, 42, 0.8)"
            stroke="#10b981"
            strokeWidth={2}
            shadowColor="#000000"
            shadowBlur={10}
          />
          {/* Left Arrow */}
          <Line points={[-6, -5, -11, 0, -6, 5]} stroke="#10b981" strokeWidth={2} lineCap="round" lineJoin="round" listening={false} />
          {/* Right Arrow */}
          <Line points={[6, -5, 11, 0, 6, 5]} stroke="#10b981" strokeWidth={2} lineCap="round" lineJoin="round" listening={false} />
        </Group>
      </Group>
    </Group>
  );
};
