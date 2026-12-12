import * as THREE from 'three';
import { OutlinePass } from 'three/addons/postprocessing/OutlinePass.js';

/** Contorno de la pieza bajo el puntero: morado de la app, más suave que el de la selección. */
export const HOVER_OUTLINE_COLOR = '#a855f7';
const HOVER_HIDDEN_EDGE_COLOR = '#581c87';
const HOVER_EDGE_STRENGTH = 3;
const HOVER_EDGE_THICKNESS = 1;

export interface HoverOutline {
  readonly pass: OutlinePass;
  /** Devuelve el pase de selección a su estado original y libera el de hover. */
  detach(): void;
}

/**
 * Añade un segundo contorno (hover) que se dibuja justo después del de selección.
 *
 * `EngineService` no expone su `EffectComposer`, así que el pase de hover se
 * encadena al de selección: ambos pintan sobre el mismo buffer (no intercambian
 * buffers) y solo el último vuelca a pantalla, igual que si fueran dos pases
 * consecutivos del composer. Solo se usa con la instancia de motor de esta página.
 */
export function attachHoverOutline(
  selectionPass: OutlinePass,
  scene: THREE.Scene,
  camera: THREE.Camera,
  size: THREE.Vector2,
): HoverOutline {
  const pass = new OutlinePass(size.clone(), scene, camera);
  pass.visibleEdgeColor.set(HOVER_OUTLINE_COLOR);
  pass.hiddenEdgeColor.set(HOVER_HIDDEN_EDGE_COLOR);
  pass.edgeStrength = HOVER_EDGE_STRENGTH;
  pass.edgeThickness = HOVER_EDGE_THICKNESS;
  pass.edgeGlow = 0;

  const originalRender = selectionPass.render;
  const originalSetSize = selectionPass.setSize;

  selectionPass.render = (renderer, writeBuffer, readBuffer, deltaTime, maskActive) => {
    const toScreen = selectionPass.renderToScreen;
    selectionPass.renderToScreen = false;
    originalRender.call(selectionPass, renderer, writeBuffer, readBuffer, deltaTime, maskActive);
    selectionPass.renderToScreen = toScreen;

    pass.renderToScreen = toScreen;
    pass.render(renderer, writeBuffer, readBuffer, deltaTime, maskActive);
  };

  selectionPass.setSize = (width, height) => {
    originalSetSize.call(selectionPass, width, height);
    pass.setSize(width, height);
  };

  return {
    pass,
    detach: () => {
      selectionPass.render = originalRender;
      selectionPass.setSize = originalSetSize;
      pass.selectedObjects = [];
      pass.dispose();
    },
  };
}
