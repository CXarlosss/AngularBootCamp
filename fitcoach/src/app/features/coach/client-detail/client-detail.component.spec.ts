import { describe, it, expect } from 'vitest';
import { computeClientInitials } from './client-detail.component';

describe('computeClientInitials', () => {
  it('should return empty string when name is undefined or null', () => {
    expect(computeClientInitials(undefined)).toBe('');
    expect(computeClientInitials(null)).toBe('');
  });

  it('should return empty string when name is empty or only whitespace', () => {
    expect(computeClientInitials('')).toBe('');
    expect(computeClientInitials('   ')).toBe('');
  });

  it('should return empty string during initial loading placeholder', () => {
    expect(computeClientInitials('Cargando...')).toBe('');
  });

  it('should extract first initial for a single name', () => {
    expect(computeClientInitials('Carlos')).toBe('C');
    expect(computeClientInitials('atleta')).toBe('A');
  });

  it('should extract two uppercase initials for full name', () => {
    expect(computeClientInitials('Carlos Gomez')).toBe('CG');
    expect(computeClientInitials('maria lopez')).toBe('ML');
  });

  it('should cap initials at maximum 2 characters for long compound names', () => {
    expect(computeClientInitials('Juan Carlos Garcia Fernandez')).toBe('JC');
  });

  it('should safely handle multiple consecutive and irregular spaces', () => {
    expect(computeClientInitials('  Ana   Del  Pilar ')).toBe('AD');
    expect(computeClientInitials('\tRoberto \n Diaz ')).toBe('RD');
  });
});
