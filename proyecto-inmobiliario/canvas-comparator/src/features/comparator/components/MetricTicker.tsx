import React, { useState, useEffect, useRef } from 'react';
import { Text } from 'react-konva';

interface MetricTickerProps {
  value: number;
  prefix?: string;
  suffix?: string;
  x: number;
  y: number;
  fontSize?: number;
  fontColor?: string;
}

export const MetricTicker: React.FC<MetricTickerProps> = ({
  value,
  prefix = '',
  suffix = '',
  x,
  y,
  fontSize = 20,
  fontColor = '#ffffff',
}) => {
  const [displayValue, setDisplayValue] = useState(value);
  const startValRef = useRef(value);
  const startTimeRef = useRef<number | null>(null);

  useEffect(() => {
    const start = displayValue;
    const target = value;
    const duration = 650; // ms

    if (start === target) return;

    let frameId: number;
    const easeOutExpo = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

    const step = (timestamp: number) => {
      if (!startTimeRef.current) startTimeRef.current = timestamp;
      const progress = Math.min((timestamp - startTimeRef.current) / duration, 1);
      const eased = easeOutExpo(progress);

      const current = Math.round(start + (target - start) * eased);
      setDisplayValue(current);

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        startTimeRef.current = null;
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [value, displayValue]);

  const formatted = `${prefix}${displayValue.toLocaleString('es-ES')}${suffix}`;

  return (
    <Text
      text={formatted}
      x={x}
      y={y}
      fontSize={fontSize}
      fontStyle="bold"
      fontFamily="'JetBrains Mono', 'Fira Code', monospace"
      fill={fontColor}
      listening={false}
    />
  );
};
