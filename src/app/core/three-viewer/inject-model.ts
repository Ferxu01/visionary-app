import { computed, effect, inject } from '@angular/core';
import {
  EXPLOSION_CONFIGS,
  MODEL_PATHS,
  type ModelType,
} from '@core/three-engine/three-engine.model';
import { MODEL_LOADER } from './model-loader';
import { cloneModel, disposeModel, fitView, meshesOf } from './model.util';

/**
 * Carga el modelo de un corte y deriva lo que necesita cualquier visor. Cada llamada
 * tiene su propia copia del modelo. Se llama en el contexto de inyección del componente.
 */
export function injectModel(modelType: () => ModelType) {
  const loader = inject(MODEL_LOADER)(() => MODEL_PATHS[modelType()]);

  const model = computed(() => {
    const scene = loader.scene();
    return scene ? cloneModel(scene) : null;
  });
  const fit = computed(() => {
    const current = model();
    return current ? fitView(current) : null;
  });
  const offsets = computed(() => EXPLOSION_CONFIGS[modelType()]);
  const maxOffset = computed(() =>
    Math.max(0, ...Object.values(offsets()).map((offset) => offset.length())),
  );
  const canExplode = computed(() => {
    const current = model();
    return !!current && meshesOf(current).some((mesh) => offsets()[mesh.name.toLowerCase()]);
  });

  effect((onCleanup) => {
    const current = model();
    if (current) onCleanup(() => disposeModel(current));
  });

  return { loader, model, fit, offsets, maxOffset, canExplode };
}
