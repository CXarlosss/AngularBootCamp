import { uuidv7 } from 'uuidv7';

/**
 * Genera un UUIDv7 secuencial basado en tiempo.
 * Perfecto para ser usado como PRIMARY KEY en bases de datos relacionales.
 */
export const generateId = () => uuidv7();
