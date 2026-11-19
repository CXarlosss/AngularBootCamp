import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { properties } from '../../../../../shared/src/data/properties';
import { getComparisonPair } from '../../../../../shared/src/data/queries';
import type { Property } from '../../../../../shared/src/types/property';

export interface ComparatorParams {
  leftProperty: Property;
  rightProperty: Property;
  leftId: string;
  rightId: string;
}

export function useComparatorParams() {
  const [searchParams, setSearchParams] = useSearchParams();

  const leftIdParam = searchParams.get('left');
  const rightIdParam = searchParams.get('right');

  // Resolver propiedades garantizando que nunca sean nulas
  const { leftProperty, rightProperty } = useMemo(() => {
    const [defaultLeft, defaultRight] = getComparisonPair();

    const left = properties.find((p) => p.id === leftIdParam) ?? defaultLeft;
    const right = properties.find((p) => p.id === rightIdParam) ?? defaultRight;

    return { leftProperty: left, rightProperty: right };
  }, [leftIdParam, rightIdParam]);

  const updateComparison = useCallback(
    (side: 'left' | 'right', propertyId: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set(side, propertyId);
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const swapProperties = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('left', rightProperty.id);
        next.set('right', leftProperty.id);
        return next;
      },
      { replace: true }
    );
  }, [leftProperty.id, rightProperty.id, setSearchParams]);

  return {
    leftProperty,
    rightProperty,
    leftId: leftProperty.id,
    rightId: rightProperty.id,
    updateComparison,
    swapProperties,
  };
}
