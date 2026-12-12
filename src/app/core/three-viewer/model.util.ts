import { resolvePart } from '@core/components/model-part-picker/model-part-picker.util';
import {
  ANIMATION_DURATION,
  ANIMATION_EASE,
  type EyePart,
  normalizePartName,
} from '@core/three-engine/three-engine.model';
import gsap from 'gsap';
import * as THREE from 'three';

export interface CameraView {
  readonly position: [number, number, number];
  readonly target: [number, number, number];
  readonly radius: number;
}

/** Orden para la cámara; cada objeto nuevo se ejecuta una vez. */
export type CameraCommand =
  | { readonly type: 'focus'; readonly object: THREE.Object3D }
  | { readonly type: 'unfocus' }
  | { readonly type: 'reset' }
  | { readonly type: 'view'; readonly view: CameraView }
  | { readonly type: 'zoom'; readonly factor: number };

export const CAMERA_FOV = 75;
/** Opacidad de las piezas que no están enfocadas. */
export const FADED_OPACITY = 0.05;

const initialPositions = new WeakMap<THREE.Object3D, THREE.Vector3>();
const initialOpacity = new WeakMap<THREE.Material, { opacity: number; transparent: boolean }>();

/**
 * Copia del modelo con materiales propios. El cargador guarda el original en caché:
 * trabajando sobre una copia, volver a un corte lo muestra sin despiece ni ocultas.
 */
export function cloneModel(source: THREE.Object3D): THREE.Object3D {
  const model = source.clone(true);
  model.traverse((child) => {
    initialPositions.set(child, child.position.clone());
    if (!(child instanceof THREE.Mesh)) return;
    child.material = Array.isArray(child.material)
      ? child.material.map((material) => material.clone())
      : child.material.clone();
    for (const material of [child.material].flat() as THREE.Material[]) {
      initialOpacity.set(material, {
        opacity: material.opacity,
        transparent: material.transparent,
      });
    }
  });
  return model;
}

/** Libera los materiales de una copia; geometrías y texturas siguen en la caché. */
export function disposeModel(model: THREE.Object3D): void {
  for (const mesh of meshesOf(model)) {
    for (const material of [mesh.material].flat()) material.dispose();
  }
}

/** Lleva cada pieza a su sitio, desplazada si el modelo está despiezado. */
export function arrangeParts(
  model: THREE.Object3D,
  offsets: Record<string, THREE.Vector3>,
  exploded: boolean,
  duration = ANIMATION_DURATION,
): void {
  model.traverse((child) => {
    const initial = initialPositions.get(child);
    if (!initial) return;
    const offset =
      exploded && child instanceof THREE.Mesh ? offsets[normalizePartName(child.name)] : undefined;
    const { x, y, z } = offset ? initial.clone().add(offset) : initial;
    gsap.to(child.position, { x, y, z, duration, ease: ANIMATION_EASE, overwrite: true });
  });
}

/** Atenúa todo menos la pieza enfocada; con `null` devuelve la opacidad original. */
export function fadeOthers(
  model: THREE.Object3D,
  focused: THREE.Object3D | null,
  duration = ANIMATION_DURATION,
): void {
  const kept = new Set(meshesOf(focused));
  for (const mesh of meshesOf(model)) {
    const faded = focused !== null && !kept.has(mesh);
    for (const material of [mesh.material].flat()) {
      const initial = initialOpacity.get(material);
      if (!initial) continue;
      if (faded) material.transparent = true;
      gsap.to(material, {
        opacity: faded ? FADED_OPACITY : initial.opacity,
        duration,
        ease: ANIMATION_EASE,
        overwrite: true,
        onComplete: () => {
          if (!faded) material.transparent = initial.transparent;
        },
      });
    }
  }
}

/** Oculta las mallas de las piezas ocultas, o todas menos la aislada. */
export function applyVisibility(
  model: THREE.Object3D,
  partIds: readonly EyePart[],
  hidden: ReadonlySet<string>,
  isolated: EyePart | null,
): void {
  for (const mesh of meshesOf(model)) {
    const owner = resolvePart(mesh, partIds);
    mesh.visible = owner ? isPartShown(owner, hidden, isolated) : isolated === null;
  }
}

/** Vista que encuadra el modelo entero, y un poco desde arriba. */
export function fitView(model: THREE.Object3D): CameraView {
  const box = new THREE.Box3().setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z);
  const distance = Math.abs(maxDim / 2 / Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV) / 2)) * 2.5;

  return {
    position: [center.x, center.y + maxDim * 0.2, center.z + distance],
    target: [center.x, center.y, center.z],
    radius: box.getBoundingSphere(new THREE.Sphere()).radius,
  };
}

/**
 * La misma vista girada `azimuthDegrees` alrededor del eje vertical y a
 * `distanceFactor` veces su distancia al modelo.
 */
export function orbitView(
  view: CameraView,
  azimuthDegrees: number,
  distanceFactor = 1,
): CameraView {
  const target = new THREE.Vector3(...view.target);
  const position = new THREE.Vector3(...view.position)
    .sub(target)
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(azimuthDegrees))
    .multiplyScalar(distanceFactor)
    .add(target);
  return { ...view, position: position.toArray() };
}

/** Objeto del modelo que representa la pieza; de padres a hijos, para tomar su grupo. */
export function findPart(model: THREE.Object3D, partId: string): THREE.Object3D | null {
  let found: THREE.Object3D | null = null;
  model.traverse((child) => {
    if (!found && child !== model && normalizePartName(child.name) === partId) found = child;
  });
  return found;
}

/** El contorno de `postprocessing` marca mallas: un grupo no propaga la selección a sus hijas. */
export function meshesOf(object: THREE.Object3D | null): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];
  object?.traverse((child) => {
    if (child instanceof THREE.Mesh) meshes.push(child);
  });
  return meshes;
}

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
