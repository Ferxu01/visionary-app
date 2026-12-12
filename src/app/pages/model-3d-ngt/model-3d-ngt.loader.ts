import { InjectionToken } from '@angular/core';
import { gltfResource, progress } from 'angular-three-soba/loaders';
import { type Object3D } from 'three';

export interface ModelLoader {
  /** Escena del modelo cargado, o `null` mientras no lo está. */
  scene(): Object3D | null;
  failed(): boolean;
  /** Porcentaje descargado. */
  percent(): number;
  reload(): void;
}

/**
 * Carga de modelos con angular-three. Es un token para que los tests la sustituyan
 * sin WebGL. La función se llama en el contexto de inyección del componente.
 */
export const MODEL_LOADER = new InjectionToken<(url: () => string) => ModelLoader>('MODEL_LOADER', {
  providedIn: 'root',
  factory: () => (url) => {
    const gltf = gltfResource(url);
    const loading = progress();
    return {
      scene: () => (gltf.hasValue() ? (gltf.value()?.scene ?? null) : null),
      failed: () => gltf.status() === 'error',
      percent: () => loading.progress(),
      reload: () => void gltf.reload(),
    };
  },
});
