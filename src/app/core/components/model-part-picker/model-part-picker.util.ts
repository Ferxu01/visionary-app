import type * as THREE from 'three';
import { type EyePart, isEyePart, normalizePartName } from '@core/three-engine/three-engine.model';

/** Por debajo de esta opacidad una pieza se ve a través y no se considera la "visible". */
const SEE_THROUGH_OPACITY = 0.5;

export interface PartCandidate {
  part: EyePart;
  /** La pieza es casi transparente (córnea, humores, cristalino): se ve lo que hay detrás. */
  seeThrough: boolean;
}

/**
 * Pieza a la que pertenece un objeto del modelo: el propio objeto o el primer
 * antecesor cuyo nombre es una parte seleccionable.
 */
export function resolvePart(
  object: THREE.Object3D,
  selectable: readonly EyePart[],
): EyePart | null {
  let current: THREE.Object3D | null = object;
  while (current) {
    const part = normalizePartName(current.name);
    if (isEyePart(part) && selectable.includes(part)) return part;
    current = current.parent;
  }
  return null;
}

function isVisible(object: THREE.Object3D): boolean {
  let current: THREE.Object3D | null = object;
  while (current) {
    if (!current.visible) return false;
    current = current.parent;
  }
  return true;
}

function isSeeThrough(object: THREE.Object3D): boolean {
  const material = (object as Partial<THREE.Mesh>).material;
  const materials = Array.isArray(material) ? material : material ? [material] : [];
  return (
    materials.length > 0 &&
    materials.every((mat) => mat.transparent && mat.opacity < SEE_THROUGH_OPACITY)
  );
}

/**
 * Piezas seleccionables bajo el puntero, sin repetir y de delante hacia atrás.
 * Se ignoran los objetos ocultos y los totalmente invisibles.
 */
export function getPartCandidates(
  intersections: readonly THREE.Intersection[],
  selectable: readonly EyePart[],
): PartCandidate[] {
  const candidates: PartCandidate[] = [];
  for (const { object } of intersections) {
    if (!isVisible(object)) continue;
    const part = resolvePart(object, selectable);
    if (!part || candidates.some((candidate) => candidate.part === part)) continue;
    candidates.push({ part, seeThrough: isSeeThrough(object) });
  }
  return candidates;
}

/**
 * Pieza que el usuario está viendo en ese punto: la primera opaca. Las piezas
 * transparentes que tiene delante (p. ej. la córnea sobre el iris) no le roban el clic.
 */
export function pickVisiblePart(candidates: readonly PartCandidate[]): EyePart | null {
  return (candidates.find((candidate) => !candidate.seeThrough) ?? candidates[0])?.part ?? null;
}
