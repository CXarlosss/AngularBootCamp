import { ViewportConfig } from './types';

/**
 * Matriz estricta de viewports requerida para FitCoach:
 * 320x568, 360x640, 390x844, 430x932, 768x1024, 1024x768,
 * 1280x800, 1440x900, 1920x1080 y móvil landscape 844x390.
 */
export const AUDIT_VIEWPORTS: ViewportConfig[] = [
  {
    id: '320x568',
    name: '320x568-mobile-narrow',
    width: 320,
    height: 568,
    isMobile: true,
    hasTouch: true,
    description: 'Móvil estrecho (iPhone SE 1st gen / viewport base mínimo)'
  },
  {
    id: '360x640',
    name: '360x640-mobile-compact',
    width: 360,
    height: 640,
    isMobile: true,
    hasTouch: true,
    description: 'Móvil Android compacto standard'
  },
  {
    id: '390x844',
    name: '390x844-mobile-standard',
    width: 390,
    height: 844,
    isMobile: true,
    hasTouch: true,
    description: 'iPhone moderno standard (12 / 13 / 14 / 15)'
  },
  {
    id: '430x932',
    name: '430x932-mobile-large',
    width: 430,
    height: 932,
    isMobile: true,
    hasTouch: true,
    description: 'iPhone Pro Max / Android grande'
  },
  {
    id: '844x390',
    name: '844x390-mobile-landscape',
    width: 844,
    height: 390,
    isMobile: true,
    hasTouch: true,
    description: 'Móvil en apaisado (Landscape fitness view)'
  },
  {
    id: '768x1024',
    name: '768x1024-tablet-portrait',
    width: 768,
    height: 1024,
    isMobile: true,
    hasTouch: true,
    description: 'iPad / Tablet en modo vertical (Breakpoint Desktop inicial)'
  },
  {
    id: '1024x768',
    name: '1024x768-tablet-landscape',
    width: 1024,
    height: 768,
    isMobile: false,
    hasTouch: false,
    description: 'iPad / Tablet apaisado o laptop ultracompacta'
  },
  {
    id: '1280x800',
    name: '1280x800-laptop-compact',
    width: 1280,
    height: 800,
    isMobile: false,
    hasTouch: false,
    description: 'Portátil 13" o pantalla de resolución común'
  },
  {
    id: '1440x900',
    name: '1440x900-desktop-standard',
    width: 1440,
    height: 900,
    isMobile: false,
    hasTouch: false,
    description: 'Escritorio MacBook / monitor standard'
  },
  {
    id: '1920x1080',
    name: '1920x1080-desktop-fhd',
    width: 1920,
    height: 1080,
    isMobile: false,
    hasTouch: false,
    description: 'Monitor Full HD escritorio amplio'
  }
];

