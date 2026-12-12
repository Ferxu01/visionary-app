# Visor 3D con angular-three

## Piezas compartidas (`core/three-viewer`)

- **`injectModel(corte)`**: carga el GLB del corte y devuelve su copia del modelo, la vista que lo encuadra y su despiece. Libera los materiales de la copia; geometrías y texturas quedan en la caché del cargador.
- **`MODEL_LOADER`**: token que envuelve `gltfResource` y `progress()`. En los tests se sustituye, porque no hay WebGL.
- **`ModelSceneComponent`**: contenido del `<ngt-canvas>`: luces, modelo, controles de órbita y contornos. Recibe órdenes de cámara (`CameraCommand`) y emite los eventos de puntero sobre el modelo.
- **`model.util.ts`**: funciones sobre el modelo (copia, despiece, atenuado, visibilidad, encuadre y límites de zoom).

Los nombres de las mallas se comparan con `normalizePartName`, así que las configuraciones van en minúsculas.

Quien use `<ngt-canvas>` necesita `provideNgtRenderer()` en los `providers` de su ruta.

## Modelos y configuración

`three-engine.model.ts` contiene:

- `MODEL_PATHS` y el tipo `ModelType`: `'Sin Corte' | 'Sagital' | 'Frontal'`.
- `EXPLOSION_CONFIGS`: por modelo, nombre de malla → vector de desplazamiento al despiezar.
- Constantes de animación (duraciones, easing).

Para añadir un modelo: GLB en `public/assets/models/`, entrada en `MODEL_PATHS`/`ModelType` y su `EXPLOSION_CONFIGS`.

## Atajos de teclado

`InputManagerService.registerKeyBinding` asocia una tecla a un objeto que implementa:

```ts
interface Command {
  execute(): void;
  undo?(): void;
}
```

`Model3dComponent` registra H, G y Escape, y los retira al salir.
