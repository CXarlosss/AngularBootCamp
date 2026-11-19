import React, { useMemo, useRef, useEffect, useCallback, useState } from 'react';
import { Group, Rect, Text, Image as KonvaImage } from 'react-konva';
import useImage from 'use-image';
import Konva from 'konva';
import type { Property } from '../../../../../shared/src/types/property';
import { useCanvasStore } from '../store/useCanvasStore';
import type { CanvasCardState } from '../types/canvas';
import { calculateMortgage } from '../../../../../shared/src/lib/mortgage-engine';

interface PropertyCanvasCardProps {
  cardState: CanvasCardState;
  property: Property;
  otherProperty?: Property;
  onSelect?: (id: string) => void;
  isSelected?: boolean;
}

const CARD_WIDTH = 340;
const CARD_HEIGHT = 680;
const IMAGE_PAD = 12;
const IMAGE_HEIGHT = 200;

export const PropertyCanvasCard: React.FC<PropertyCanvasCardProps> = ({ 
  cardState, 
  property, 
  otherProperty,
  onSelect,
  isSelected
}) => {
  const groupRef = useRef<Konva.Group>(null);
  const { updateCardPosition, updateCardDragging, bringToFront, presentationMode } = useCanvasStore();
  const [image] = useImage(property.media.coverUrl || property.media.floorPlanSvgUrl, 'anonymous');

  // Estado para el hover de botones (esto forzará re-render solo cuando pasemos por encima del botón)
  const [hoveredBtn, setHoveredBtn] = useState<'details' | 'simulate' | null>(null);

  const applyCache = useCallback(() => {
    const node = groupRef.current;
    if (!node) return;
    
    // Dejar margen para que el blur de la sombra no se corte en el buffer
    const padding = 40;
    node.cache({
      x: -padding,
      y: -padding,
      width: CARD_WIDTH + padding * 2,
      height: CARD_HEIGHT + padding * 2,
      pixelRatio: Math.min(window.devicePixelRatio, 2),
    });
  }, []);

  const clearCacheAndDraw = useCallback(() => {
    const node = groupRef.current;
    if (node) {
      node.clearCache();
      node.getLayer()?.batchDraw();
    }
  }, []);

  useEffect(() => {
    // Si la imagen carga, aplicamos la caché
    if (image) {
      applyCache();
    }
    // Reaplicamos caché si cambian cosas visuales importantes
  }, [image, applyCache, property, otherProperty, isSelected, hoveredBtn, presentationMode]);

  // Cálculos comparativos
  const getComparisonColor = (value1: number, value2: number | undefined, isHigherBetter: boolean = true) => {
    if (value2 === undefined) return '#94a3b8'; 
    if (value1 === value2) return '#94a3b8';
    const isBetter = isHigherBetter ? value1 > value2 : value1 < value2;
    return isBetter ? '#10b981' : '#475569';
  };

  const pricePerSqm = property.price / property.surfaceArea;
  const otherPricePerSqm = otherProperty ? (otherProperty.price / otherProperty.surfaceArea) : undefined;

  const mortgageEst = useMemo(() => {
    if (cardState.customMortgage) return cardState.customMortgage;
    return calculateMortgage({
      propertyPrice: property.price,
      downPayment: property.price * 0.2,
      years: 30,
      annualInterestRate: 3
    }).monthlyPayment;
  }, [property.price, cardState.customMortgage]);

  const otherMortgageEst = useMemo(() => otherProperty ? calculateMortgage({
    propertyPrice: otherProperty.price,
    downPayment: otherProperty.price * 0.2,
    years: 30,
    annualInterestRate: 3
  }).monthlyPayment : undefined, [otherProperty]);

  const netCashFlow = property.financials.estimatedMonthlyRent - mortgageEst;
  
  // Determinar el ganador global (sumando victorias en KPIs)
  const isGlobalWinner = useMemo(() => {
    if (!otherProperty || !otherPricePerSqm || !otherMortgageEst) return false;
    let myWins = 0, otherWins = 0;
    const compare = (v1: number, v2: number, highBest: boolean) => {
      if (v1 === v2) return;
      if (highBest ? v1 > v2 : v1 < v2) myWins++; else otherWins++;
    };
    compare(property.price, otherProperty.price, false);
    compare(property.surfaceArea, otherProperty.surfaceArea, true);
    compare(pricePerSqm, otherPricePerSqm, false);
    compare(property.financials.expectedGrossYield, otherProperty.financials.expectedGrossYield, true);
    compare(mortgageEst, otherMortgageEst, false);
    return myWins > otherWins;
  }, [property, otherProperty, pricePerSqm, otherPricePerSqm, mortgageEst, otherMortgageEst]);

  const renderMetric = (yPos: number, label: string, value: string, rawVal: number, otherRawVal?: number, isHigherBetter: boolean = true, isCurrency: boolean = false, isPercent: boolean = false, showDelta: boolean = true) => {
    const textColor = getComparisonColor(rawVal, otherRawVal, isHigherBetter);

    let diffGroup = null;
    if (showDelta && otherRawVal !== undefined && rawVal !== otherRawVal) {
      const diff = rawVal - otherRawVal;
      const isBetter = isHigherBetter ? diff > 0 : diff < 0;
      const diffColor = isBetter ? '#10b981' : '#f43f5e';
      const diffBg = isBetter ? 'rgba(16, 185, 129, 0.15)' : 'rgba(244, 63, 94, 0.15)';
      const sign = diff > 0 ? '+' : '';
      
      let diffStr = '';
      if (isCurrency) diffStr = `${sign}$${Math.abs(Math.round(diff)).toLocaleString('es-ES')}`;
      else if (isPercent) diffStr = `${sign}${diff.toFixed(2)}%`;
      else diffStr = `${sign}${Math.round(diff)}`;

      const diffWidth = diffStr.length * 6 + 12;
      diffGroup = (
        <Group x={CARD_WIDTH - IMAGE_PAD * 2 - diffWidth + 10} y={-2} listening={false}>
          <Rect width={diffWidth} height={20} fill={diffBg} cornerRadius={4} listening={false} />
          <Text text={diffStr} x={6} y={5} fontSize={10} fontFamily="Roboto Mono, monospace" fill={diffColor} fontStyle="bold" listening={false} />
        </Group>
      );
    }

    return (
      <Group y={yPos} listening={false}>
        <Text text={label} fontSize={13} fill="#64748b" fontFamily="Inter, sans-serif" fontStyle="600" listening={false} />
        <Text 
          text={value} 
          x={110} 
          y={0}
          fontSize={14} 
          fontFamily="Roboto Mono, monospace"
          fontStyle="bold"
          fill={textColor} 
          listening={false}
        />
        {diffGroup}
      </Group>
    );
  };

  const handleDragStart = (e: Konva.KonvaEventObject<DragEvent>) => {
    const node = e.target as Konva.Group;
    bringToFront(cardState.id, 'card');
    updateCardDragging(cardState.id, true);
    if (!presentationMode) onSelect?.(cardState.id);
    
    // Limpiamos caché durante la animación pesada de drag si queremos, pero la rotación/escala 
    // en la GPU es rapidísima con la caché activa. Mantenemos caché para +FPS.
    
    node.to({
      rotation: -1.8,
      scaleX: 1.03,
      scaleY: 1.03,
      duration: 0.18,
      easing: Konva.Easings.EaseIn
    });
  };

  const handleDragEnd = (e: Konva.KonvaEventObject<DragEvent>) => {
    const node = e.target as Konva.Group;
    updateCardDragging(cardState.id, false);
    
    // Compensar el offset para guardado exacto
    updateCardPosition(cardState.id, node.x() - CARD_WIDTH / 2, node.y() - CARD_HEIGHT / 2);
    
    node.to({
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      duration: 0.35,
      easing: Konva.Easings.ElasticEaseOut,
      onFinish: () => {
        applyCache(); // Re-aplicar caché una vez estabilizado
      }
    });
  };

  const cardStroke = isGlobalWinner ? '#10b981' : isSelected ? 'rgba(16,185,129,0.5)' : '#2a3447';
  const cardStrokeWidth = isGlobalWinner || isSelected ? 2 : 1;
  const baseShadowColor = isGlobalWinner ? '#10b981' : '#000000';

  return (
    <Group
      ref={groupRef}
      x={cardState.x + CARD_WIDTH / 2}
      y={cardState.y + CARD_HEIGHT / 2}
      offsetX={CARD_WIDTH / 2}
      offsetY={CARD_HEIGHT / 2}
      draggable={!presentationMode}
      onClick={() => { if (!presentationMode) onSelect?.(cardState.id); }}
      onTap={() => { if (!presentationMode) onSelect?.(cardState.id); }}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      {/* Fondo y Sombra */}
      <Rect
        width={CARD_WIDTH}
        height={CARD_HEIGHT}
        fill="#161c28"
        cornerRadius={20}
        shadowColor={baseShadowColor}
        shadowBlur={isGlobalWinner ? 30 : 20}
        shadowOffset={{ x: 0, y: 15 }}
        shadowOpacity={isGlobalWinner ? 0.45 : 0.6}
        stroke={cardStroke}
        strokeWidth={cardStrokeWidth}
      />
      
      {/* Gradiente Glassmorphism */}
      <Rect
        width={CARD_WIDTH}
        height={CARD_HEIGHT * 0.45}
        cornerRadius={[20, 20, 0, 0]}
        fillLinearGradientStartPoint={{ x: 0, y: 0 }}
        fillLinearGradientEndPoint={{ x: 0, y: CARD_HEIGHT * 0.45 }}
        fillLinearGradientColorStops={[0, 'rgba(255,255,255,0.05)', 1, 'rgba(255,255,255,0)']}
        listening={false}
      />

      <Group listening={false}>
        <KonvaImage
          image={image}
          x={IMAGE_PAD}
          y={IMAGE_PAD}
          width={CARD_WIDTH - IMAGE_PAD * 2}
          height={IMAGE_HEIGHT}
          cornerRadius={12}
        />
        <Rect
          x={IMAGE_PAD}
          y={IMAGE_PAD + IMAGE_HEIGHT - 60}
          width={CARD_WIDTH - IMAGE_PAD * 2}
          height={60}
          cornerRadius={[0, 0, 12, 12]}
          fillLinearGradientStartPoint={{ x: 0, y: 0 }}
          fillLinearGradientEndPoint={{ x: 0, y: 60 }}
          fillLinearGradientColorStops={[0, 'rgba(17,21,32,0)', 1, 'rgba(17,21,32,0.9)']}
        />
      </Group>

      <Text
        text={property.title.toUpperCase()}
        x={IMAGE_PAD + 10}
        y={IMAGE_HEIGHT + 35}
        fontSize={16}
        fontFamily="Inter, sans-serif"
        fontStyle="900"
        fill="#ffffff"
        width={CARD_WIDTH - IMAGE_PAD * 2 - 20}
        wrap="none"
        ellipsis={true}
        listening={false}
      />

      <Text
        text={property.district}
        x={IMAGE_PAD + 10}
        y={IMAGE_HEIGHT + 58}
        fontSize={12}
        fontFamily="Inter, sans-serif"
        fontStyle="600"
        fill="#94a3b8" 
        listening={false}
      />

      <Rect x={IMAGE_PAD} y={IMAGE_HEIGHT + 80} width={CARD_WIDTH - IMAGE_PAD * 2} height={1} fill="#334155" listening={false} />

      {/* MÉTRICAS (Ampliadas) */}
      <Group x={IMAGE_PAD + 5} y={IMAGE_HEIGHT + 100} listening={false}>
        {renderMetric(0, "Price", `$${property.price.toLocaleString('es-ES')}`, property.price, otherProperty?.price, false, true, false)}
        {renderMetric(26, "Surface Area", `${property.surfaceArea} m²`, property.surfaceArea, otherProperty?.surfaceArea, true, false, false)}
        {renderMetric(52, "Price / m²", `$${Math.round(pricePerSqm).toLocaleString('es-ES')}`, pricePerSqm, otherPricePerSqm, false, true, false)}
        {renderMetric(78, "Condition", property.condition.replace('_', ' ').toUpperCase(), 0, 0, true, false, false, false)}
        {renderMetric(104, "Layout", `${property.bedrooms} Bed, ${property.bathrooms} Bath`, property.bedrooms, otherProperty?.bedrooms, true, false, false)}
        {renderMetric(130, "Est. Rent", `$${property.financials.estimatedMonthlyRent.toLocaleString('es-ES')}/mo`, property.financials.estimatedMonthlyRent, otherProperty?.financials.estimatedMonthlyRent, true, true, false)}
        {renderMetric(156, "Net Yield", `${property.financials.expectedGrossYield.toFixed(2)}%`, property.financials.expectedGrossYield, otherProperty?.financials.expectedGrossYield, true, false, true)}
        {renderMetric(182, "Est. Mortgage", `$${Math.round(mortgageEst).toLocaleString('es-ES')}/mo`, mortgageEst, otherMortgageEst, false, true, false)}
      </Group>

      <Rect x={IMAGE_PAD} y={IMAGE_HEIGHT + 310} width={CARD_WIDTH - IMAGE_PAD * 2} height={1} fill="#334155" listening={false} />

      {/* MINI CHART (Cash Flow Projections) */}
      <Group x={IMAGE_PAD + 5} y={IMAGE_HEIGHT + 330} listening={false}>
        <Text text="5-Year Projected Cash Flow" fontSize={11} fill="#94a3b8" fontFamily="Inter, sans-serif" fontStyle="600" />
        
        {/* Simple Bar Chart */}
        {[1, 2, 3, 4, 5].map((year, idx) => {
          // Asumimos un pequeño crecimiento anual de renta del 2%
          const projectedRent = property.financials.estimatedMonthlyRent * Math.pow(1.02, year);
          const annualNet = (projectedRent - mortgageEst) * 12;
          const isPositive = annualNet >= 0;
          
          // Max height for bar is 50px. Approximate max value around $10,000 for scale.
          const barHeight = Math.min(50, Math.abs(annualNet) / 200); 
          const barY = isPositive ? 75 - barHeight : 75;

          return (
            <Group x={idx * (55)} y={20} key={year}>
              {/* Barras de proyección */}
              <Rect 
                y={barY} 
                width={30} 
                height={barHeight} 
                fill={isPositive ? '#10b981' : '#f43f5e'} 
                cornerRadius={[4, 4, isPositive ? 0 : 4, isPositive ? 0 : 4]} 
                opacity={0.8}
              />
              <Text 
                text={`Y${year}`} 
                y={80} 
                x={4}
                fontSize={10} 
                fill="#64748b" 
                fontFamily="Inter" 
              />
              <Text 
                text={`$${Math.round(annualNet/1000)}k`} 
                y={barY - 14} 
                x={-2}
                fontSize={9} 
                fill={isPositive ? '#34d399' : '#fb7185'} 
                fontFamily="Roboto Mono, monospace" 
                fontStyle="bold"
              />
            </Group>
          );
        })}
        {/* Zero Line */}
        <Rect y={95} width={CARD_WIDTH - IMAGE_PAD * 2 - 10} height={1} fill="rgba(148,163,184,0.3)" />
      </Group>

      {/* BOTONES INTERACTIVOS */}
      {!presentationMode && (
        <Group y={CARD_HEIGHT - 65} x={IMAGE_PAD}>
          {/* View Details Button */}
          <Group 
            x={0} 
            onMouseEnter={() => { clearCacheAndDraw(); setHoveredBtn('details'); document.body.style.cursor = 'pointer'; }}
            onMouseLeave={() => { clearCacheAndDraw(); setHoveredBtn(null); document.body.style.cursor = 'default'; }}
            onClick={() => console.log('View Details:', property.id)}
            onTap={() => console.log('View Details:', property.id)}
          >
            <Rect 
              width={145} 
              height={40} 
              cornerRadius={8} 
              fill={hoveredBtn === 'details' ? 'rgba(51,65,85,0.6)' : 'transparent'} 
              stroke="#334155"
              strokeWidth={1}
            />
            <Text text="View Details" x={34} y={14} fontSize={13} fill="#94a3b8" fontFamily="Inter, sans-serif" fontStyle="600" listening={false} />
          </Group>

          {/* Simulate Renovation Button */}
          <Group 
            x={155} 
            onMouseEnter={() => { clearCacheAndDraw(); setHoveredBtn('simulate'); document.body.style.cursor = 'pointer'; }}
            onMouseLeave={() => { clearCacheAndDraw(); setHoveredBtn(null); document.body.style.cursor = 'default'; }}
            onClick={() => {
              window.dispatchEvent(new CustomEvent('open-mortgage-simulator', { detail: property }));
            }}
            onTap={() => window.dispatchEvent(new CustomEvent('simulate-renovation', { detail: property.id }))}
          >
            <Rect 
              width={160} 
              height={40} 
              cornerRadius={8} 
              fill={hoveredBtn === 'simulate' ? '#059669' : '#10b981'} 
              shadowColor="#10b981"
              shadowBlur={hoveredBtn === 'simulate' ? 15 : 0}
            />
            <Text text="Simular Hipoteca" x={24} y={14} fontSize={13} fill="#ffffff" fontFamily="Inter, sans-serif" fontStyle="bold" listening={false} />
          </Group>
        </Group>
      )}

    </Group>
  );
};
