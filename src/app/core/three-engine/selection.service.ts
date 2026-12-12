import { Injectable } from '@angular/core';
import * as THREE from 'three';
import { OutlinePass } from 'three/addons/postprocessing/OutlinePass.js';
import { BehaviorSubject, Observable } from 'rxjs';
import { normalizePartName } from './three-engine.model';

@Injectable({ providedIn: 'root' })
export class SelectionService {
  private readonly selectedObjectSubject = new BehaviorSubject<THREE.Object3D | null>(null);
  selectedObject$: Observable<THREE.Object3D | null> = this.selectedObjectSubject.asObservable();

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private outlinePass!: OutlinePass;

  setOutlinePass(outlinePass: OutlinePass): void {
    this.outlinePass = outlinePass;
  }

  raycast(
    event: MouseEvent,
    camera: THREE.Camera,
    scene: THREE.Scene,
    domElement: HTMLElement,
  ): THREE.Object3D | null {
    // 1. Obtener la posición del clic relativa al canvas
    const rect = domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    // 2. Proyectar rayo desde la cámara
    this.raycaster.setFromCamera(this.pointer, camera);

    // 3. Buscar colisiones con los objetos de la escena
    const intersects = this.raycaster.intersectObjects(scene.children, true);

    if (intersects.length > 0) {
      // Primer impacto, dando preferencia a lo visible sobre lo atenuado por el foco
      const hit = intersects.find(({ object }) => !this.isFaded(object)) ?? intersects[0];
      const hitObject = this.toPart(hit.object);
      this.setSelectedObject(hitObject);
      return hitObject;
    }

    // Si hace clic en el fondo, deseleccionamos
    this.clearSelection();
    return null;
  }

  /** Sube hasta el grupo de la pieza cuando la malla es solo una de sus primitivas. */
  private toPart(object: THREE.Object3D): THREE.Object3D {
    const name = normalizePartName(object.name);
    let part = object;
    while (name && part.parent && normalizePartName(part.parent.name) === name) {
      part = part.parent;
    }
    return part;
  }

  private isFaded(object: THREE.Object3D): boolean {
    if (!(object instanceof THREE.Mesh)) return false;
    return [object.material].flat().every((material) => material.userData['faded']);
  }

  /**
   * Intersecciones del rayo que pasa por el puntero con `root`, ordenadas de la
   * más cercana a la más lejana. No modifica la selección.
   */
  intersect(
    event: MouseEvent,
    camera: THREE.Camera,
    root: THREE.Object3D,
    domElement: HTMLElement,
  ): THREE.Intersection[] {
    const rect = domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, camera);
    return this.raycaster.intersectObject(root, true);
  }

  setSelectedObject(object: THREE.Object3D | null): void {
    this.selectedObjectSubject.next(object);

    if (this.outlinePass) {
      this.outlinePass.selectedObjects = object ? [object] : [];
    }
  }

  getSelectedObject(): THREE.Object3D | null {
    return this.selectedObjectSubject.value;
  }

  clearSelection(): void {
    this.setSelectedObject(null);
  }
}
