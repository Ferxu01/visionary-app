/**
 * Utilidades para generar datos mock deterministas: los mismos datos en cada recarga,
 * para que la paginación, la búsqueda y los recuentos se puedan probar de forma repetible.
 */

/** Generador pseudoaleatorio (Park-Miller) con semilla fija: devuelve valores en [0, 1). */
export function seededRandom(seed: number): () => number {
  let state = seed % 2147483647 || 1;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

/** Elemento de la lista en la posición dada, dando la vuelta al llegar al final. */
export function cycle<T>(items: readonly T[], index: number): T {
  return items[index % items.length];
}

/** Lista `[from, from + 1, …, to]`. */
export function range(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

/** Letra del abecedario para el índice dado (`0 → A`, `25 → Z`, `26 → AA`…). */
export function letter(index: number): string {
  const base = String.fromCharCode(65 + (index % 26));
  return index < 26 ? base : `${letter(Math.floor(index / 26) - 1)}${base}`;
}
