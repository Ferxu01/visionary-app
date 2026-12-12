import { gsap } from 'gsap';
import * as THREE from 'three';
import { KeyboardIndicatorService } from '../../components/keyboard-indicator/keyboard-indicator.service';
import { EngineService } from '../engine.service';
import { Command } from '../interfaces/Command.interface';
import { SelectionService } from '../selection.service';
import { ANIMATION_DURATION, ANIMATION_EASE } from '../three-engine.model';

const DEFAULT_MESH_OPACITY = 0.05; // 0.15 antes

export class FocusPartCommand implements Command {
  constructor(
    private selectionService: SelectionService,
    private engineService: EngineService,
    private indicatorService: KeyboardIndicatorService,
  ) {}

  execute(): void {
    const selected = this.selectionService.getSelectedObject();

    // Sin objeto seleccionado se quita el foco y su indicador
    if (!selected) {
      this.engineService.resetFocus();
      if (this.indicatorService.activeMode()?.key === 'H') this.indicatorService.clearMode();
      return;
    }

    const camera = this.engineService.getCamera();
    const controls = this.engineService.getControls();
    const scene = this.engineService.getScene();

    // 1. Guardar la posición previa de la cámara si es la primera vez que enfocamos
    this.engineService.storePreFocusCameraState();

    // 2. Calcular el centro del objeto objetivo
    const boundingBox = new THREE.Box3().setFromObject(selected);
    const center = new THREE.Vector3();
    boundingBox.getCenter(center);

    // 3. Calcular la dirección y distancia óptima de acercamiento
    const direction = new THREE.Vector3();
    camera.getWorldDirection(direction).negate();

    const size = boundingBox.getSize(new THREE.Vector3());
    const maxDimension = Math.max(size.x, size.y, size.z);
    const distance = Math.max(maxDimension * 2.5, 1.5); // Distancia de seguridad para evitar traspasar el mesh

    const targetPos = center.clone().addScaledVector(direction, distance);

    // 4. Animar la posición de la cámara y el target de OrbitControls simultáneamente
    this.engineService.animateTransform(camera.position, targetPos);
    this.engineService.animateTransform(controls.target, center, () => controls.update());

    // 5. Aplicar transparencia atenuada al resto de mallas no seleccionadas
    this.applyFocusTransparency(scene, selected);

    this.indicatorService.setMode('H', 'FOCUS_MODE');
  }

  private applyFocusTransparency(scene: THREE.Scene, focusedObject: THREE.Object3D): void {
    // La pieza puede ser un grupo de mallas, y varias mallas compartir material.
    const focusedMaterials = new Set<THREE.Material>();
    focusedObject.traverse((child) => {
      if (child instanceof THREE.Mesh)
        [child.material].flat().forEach((m) => focusedMaterials.add(m));
    });

    scene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const materials = Array.isArray(child.material) ? child.material : [child.material];

        materials.forEach((mat) => {
          if (
            mat instanceof THREE.MeshStandardMaterial ||
            mat instanceof THREE.MeshPhysicalMaterial
          ) {
            // Guardar opacidad y transparencia originales en userData del material
            if (mat.userData['origOpacity'] === undefined) {
              mat.userData['origOpacity'] = mat.opacity;
              mat.userData['origTransparent'] = mat.transparent;
            }

            mat.transparent = true;

            const isFocused = focusedMaterials.has(mat);
            mat.userData['faded'] = !isFocused;
            gsap.killTweensOf(mat);
            const opacity = isFocused ? mat.userData['origOpacity'] : DEFAULT_MESH_OPACITY;
            gsap.to(mat, {
              opacity,
              duration: ANIMATION_DURATION,
              ease: ANIMATION_EASE,
            });
          }
        });
      }
    });
  }
}
