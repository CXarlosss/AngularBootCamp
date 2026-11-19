/**
 * LexoRank (Fractional Indexing) Engine
 * Genera claves alfanuméricas base-36 ordenables lexicográficamente.
 * Garantiza O(1) en operaciones de reordenamiento de listas al calcular un valor intermedio
 * sin tener que reescribir los índices de los elementos adyacentes.
 */

// Alfabeto Base-36: 0-9 seguido de a-z
const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyz';
const MIN_CHAR = ALPHABET[0];
const MAX_CHAR = ALPHABET[ALPHABET.length - 1];

/**
 * Devuelve el carácter que está exactamente en el medio de dos caracteres base-36.
 */
function getMidChar(prevChar: string, nextChar: string): string {
  const prevIndex = ALPHABET.indexOf(prevChar);
  const nextIndex = ALPHABET.indexOf(nextChar);
  
  if (prevIndex === -1 || nextIndex === -1) {
    throw new Error('Caracteres inválidos proporcionados a LexoRank.');
  }

  const midIndex = Math.floor((prevIndex + nextIndex) / 2);
  return ALPHABET[midIndex];
}

/**
 * Genera una clave lexicográfica estrictamente entre `prev` y `next`.
 * 
 * @param prev La clave anterior (o undefined si se inserta al principio).
 * @param next La clave siguiente (o undefined si se inserta al final).
 * @returns Una nueva clave base-36 intermedia.
 */
export function generateKeyBetween(prev?: string, next?: string): string {
  if (!prev && !next) {
    // Lista vacía: devolver el valor medio absoluto de nuestro rango inicial.
    return 'i'; 
  }

  if (!prev) {
    // Insertando al principio de la lista.
    // Buscamos un valor entre el "mínimo absoluto" y `next`.
    return generateKeyBetweenStr(MIN_CHAR, next!);
  }

  if (!next) {
    // Insertando al final de la lista.
    // Buscamos un valor entre `prev` y el "máximo absoluto".
    return generateKeyBetweenStr(prev, MAX_CHAR);
  }

  if (prev >= next) {
    throw new Error(`La clave prev (${prev}) debe ser menor que la clave next (${next}).`);
  }

  return generateKeyBetweenStr(prev, next);
}

function generateKeyBetweenStr(prev: string, next: string): string {
  let newKey = '';
  
  // Recorremos las claves caracter por caracter
  const maxLength = Math.max(prev.length, next.length);
  
  for (let i = 0; i < maxLength; i++) {
    const pChar = prev[i] || MIN_CHAR;
    const nChar = next[i] || MAX_CHAR;

    if (pChar === nChar) {
      // Si son iguales, simplemente copiamos el caracter a nuestra nueva clave y continuamos.
      newKey += pChar;
    } else {
      const pIndex = ALPHABET.indexOf(pChar);
      const nIndex = ALPHABET.indexOf(nChar);

      if (nIndex - pIndex > 1) {
        // Hay espacio entre los caracteres. Agarramos el del medio.
        newKey += getMidChar(pChar, nChar);
        return newKey;
      } else {
        // Diferencia de exactamente 1. No hay espacio en esta magnitud.
        // Copiamos el caracter inferior y la resolución pasa al siguiente orden de magnitud.
        newKey += pChar;
        // Agregamos el caracter intermedio del siguiente orden de magnitud del `prev`.
        return newKey + getMidChar(prev[i + 1] || MIN_CHAR, MAX_CHAR);
      }
    }
  }

  // Si llegamos hasta aquí, prev y next son virtualmente idénticos en la parte visible.
  // Resolvemos agregando un caracter medio extra.
  return newKey + getMidChar(MIN_CHAR, MAX_CHAR);
}
