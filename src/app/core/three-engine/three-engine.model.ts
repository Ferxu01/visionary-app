import * as THREE from 'three';

export type EyePart =
  | 'pupila'
  | 'iris'
  | 'cornea'
  | 'ojo'
  | 'cristalino'
  | 'cristalino_1'
  | 'cristalino_2'
  | 'epiteliopigmentario'
  | 'esclera'
  | 'coroides'
  | 'cuerpociliar'
  | 'fibraszonulares'
  | 'retina'
  | 'fovea'
  | 'nerviooptico'
  | 'humorvitreo'
  | 'humoracuoso';

export type ModelType = 'Sin Corte' | 'Sagital' | 'Frontal';
export interface ModelTypeElement {
  id: ModelType;
  name: string;
}

type BaseRoute = 'assets/models/';
export type ModelRoute =
  `${BaseRoute}ojo.glb` | `${BaseRoute}ojo_interno.glb` | `${BaseRoute}retinografia.glb`;

export const MODEL_PATHS: Record<ModelType, ModelRoute> = {
  'Sin Corte': 'assets/models/ojo.glb',
  Sagital: 'assets/models/ojo_interno.glb',
  Frontal: 'assets/models/retinografia.glb',
};

export const EXPLOSION_CONFIGS: Record<ModelType, Record<string, THREE.Vector3>> = {
  // Modelo entero (Sin Corte): Desplazamiento lineal en eje Z
  'Sin Corte': {
    cornea: new THREE.Vector3(0, 0, 2.0),
    iris: new THREE.Vector3(0, 0, 1.2),
    pupila: new THREE.Vector3(0, 0, 0.7),
    cristalino: new THREE.Vector3(0, 0, 0.3),
  },

  // Modelo con corte sagital (Interior): Desplazamiento axial combinado (X e Z)
  Sagital: {
    humorvitreo: new THREE.Vector3(4.0, 0, 0),
    retina: new THREE.Vector3(2.0, 0, 0),
    fovea: new THREE.Vector3(2.0, 0, 0),
    nerviooptico: new THREE.Vector3(2.0, 0, 0),
    coroides: new THREE.Vector3(-2.0, 0, 0),
    fibraszonulares: new THREE.Vector3(-2.0, 0, 0),
    cuerpociliar: new THREE.Vector3(-2.0, 0, 0),
    esclera: new THREE.Vector3(-4.0, 0, 0),
    cornea: new THREE.Vector3(2.0, 0, 2.0),
    iris: new THREE.Vector3(2.0, 0, 1.5),
    pupila: new THREE.Vector3(2.0, 0, 1.0),
    cristalino: new THREE.Vector3(1.5, 0, 0.25),
    humoracuoso: new THREE.Vector3(2.0, 0, 0.5),
  },

  Frontal: {
    cornea: new THREE.Vector3(0, 0, 1.5),
  },
};

/** Partes que se pueden seleccionar en cada corte (preguntas de selección en el modelo 3D). */
export const SELECTABLE_EYE_PARTS: Record<ModelType, readonly EyePart[]> = {
  'Sin Corte': ['cornea', 'iris', 'pupila', 'ojo'],
  Sagital: [
    'cornea',
    'iris',
    'cristalino',
    'humoracuoso',
    'humorvitreo',
    'cuerpociliar',
    'fibraszonulares',
    'esclera',
    'coroides',
    'epiteliopigmentario',
    'retina',
    'fovea',
    'nerviooptico',
  ],
  Frontal: ['retina', 'ojo'],
};

const ALL_EYE_PARTS: ReadonlySet<string> = new Set(Object.values(SELECTABLE_EYE_PARTS).flat());

export const MODEL_TYPES: readonly ModelType[] = ['Sin Corte', 'Sagital', 'Frontal'];

/** Clave de traducción del nombre de cada corte. */
export const MODEL_TYPE_LABEL_KEYS: Record<ModelType, string> = {
  'Sin Corte': 'NO_CUT',
  Sagital: 'SAGITTAL',
  Frontal: 'FRONTAL',
};

export function isModelType(value: unknown): value is ModelType {
  return typeof value === 'string' && (MODEL_TYPES as readonly string[]).includes(value);
}

export function isEyePart(value: unknown): value is EyePart {
  return typeof value === 'string' && ALL_EYE_PARTS.has(value);
}

/**
 * Normaliza el nombre de una malla al identificador de su parte: minúsculas, sin
 * tildes, sin sufijos numéricos de primitivas (`cristalino_1`) ni caracteres extra.
 */
export function normalizePartName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/_\d+$/, '')
    .replace(/[^a-z]/g, '');
}

/** Clave de traducción del nombre de una parte del ojo (p. ej. `EYE_PART_CORNEA`). */
export function eyePartLabelKey(part: string): string {
  return `EYE_PART_${normalizePartName(part).toUpperCase()}`;
}

/** Desplazamiento máximo (px) entre pulsar y soltar para considerar el gesto un clic y no un arrastre. */
export const CLICK_TOLERANCE_PX = 6;

export const ANIMATION_DURATION = 1.2;
export const ANIMATION_EASE = 'power2.out';
export const OUTLINE_VISIBLE_COLOR_RGB = '#ff0000';
