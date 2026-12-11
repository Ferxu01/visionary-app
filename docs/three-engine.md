# Motor 3D de librería Three.JS

## Servicios

- **`EngineService`**: escena de Three.js, cámara, renderer, OrbitControls y EffectComposer con un `OutlinePass` para el resaltado. `loadModel(tipoDeCorte, onLoad, onError)` carga los GLB de `public/assets/models/` y **pasa a minúsculas los nombres de las mallas** al cargarlos, así que cualquier referencia a una malla (configs, selección, fichas) debe ir en minúsculas. Anima explosión, reinicio y foco con GSAP.
- **`SelectionService`**: selección y resaltado de partes.
- **`DragManagerService`**: arrastre de piezas.
- **`InputManagerService`**: entrada de teclado y registro de atajos (`registerKeyBinding`).

## Modelos y configuración

`three-engine.model.ts` contiene:

- `MODEL_PATHS` y el tipo `ModelType`: `'Sin Corte' | 'Sagital' | 'Frontal'`.
- `EXPLOSION_CONFIGS`: por modelo, nombre de malla → vector de desplazamiento al despiezar.
- Constantes de animación (duraciones, easing).

Para añadir un modelo: GLB en `public/assets/models/`, entrada en `MODEL_PATHS`/`ModelType` y su `EXPLOSION_CONFIGS`.

## Patrón Command

Las acciones del visor viven en `commands/*.ts` e implementan:

```ts
interface Command {
  execute(): void;
  undo?(): void;
}
```

- Son clases normales, **no inyectables**: se construyen pasando los servicios que necesitan.
- `Model3dComponent` las asocia a teclas mediante `InputManagerService.registerKeyBinding`.
