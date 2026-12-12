import * as THREE from 'three';

/** Límites de distancia de la cámara al punto de giro de OrbitControls. */
export interface DistanceLimits {
  readonly min: number;
  readonly max: number;
}

/** Factor de cada paso de los botones de zoom. */
export const ZOOM_STEP = 1.25;

/**
 * Distancias mínima y máxima de la cámara según el tamaño del modelo: se puede
 * acercar hasta una fracción de su radio (sin atravesarlo) y alejar lo suficiente
 * para ver el modelo entero, también con las piezas separadas.
 */
export function computeDistanceLimits(
  modelRadius: number,
  fittedDistance: number,
  maxExplosionOffset = 0,
): DistanceLimits {
  const min = Math.max(modelRadius * 0.15, 0.01);
  const max = Math.max(fittedDistance * 3, (modelRadius + maxExplosionOffset) * 3, min * 2);
  return { min, max };
}

/** Distancia tras un paso de zoom (`factor` < 1 acerca), acotada a los límites. */
export function zoomDistance(current: number, factor: number, limits: DistanceLimits): number {
  return THREE.MathUtils.clamp(current * factor, limits.min, limits.max);
}

/** Una pieza se ve si no está oculta y no hay otra aislada. */
export function isPartShown(
  partId: string,
  hiddenIds: ReadonlySet<string>,
  isolatedId: string | null,
): boolean {
  return !hiddenIds.has(partId) && (isolatedId === null || isolatedId === partId);
}

/** Devuelve una copia del conjunto con `id` añadido o quitado. */
export function toggleInSet(ids: ReadonlySet<string>, id: string): ReadonlySet<string> {
  const next = new Set(ids);
  if (!next.delete(id)) next.add(id);
  return next;
}
