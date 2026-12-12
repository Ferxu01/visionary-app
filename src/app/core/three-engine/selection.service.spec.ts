import { TestBed } from '@angular/core/testing';
import * as THREE from 'three';
import { SelectionService } from './selection.service';

describe('SelectionService.raycast', () => {
  const camera = new THREE.PerspectiveCamera();
  camera.position.z = 5;
  camera.updateMatrixWorld();
  const domElement = {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
  } as HTMLElement;
  const center = { clientX: 50, clientY: 50 } as MouseEvent;

  const mesh = (name: string, z: number) => {
    const result = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
    result.name = name;
    result.position.z = z;
    return result;
  };
  const click = (...objects: THREE.Object3D[]) => {
    const scene = new THREE.Scene().add(...objects);
    scene.updateMatrixWorld();
    return TestBed.inject(SelectionService).raycast(center, camera, scene, domElement);
  };

  it('selects the whole part when it is made of several meshes', () => {
    const lens = new THREE.Group().add(mesh('cristalino_1', 0), mesh('cristalino_2', -1));
    lens.name = 'Cristalino';

    expect(click(lens)).toBe(lens);
  });

  it('prefers the visible part over a faded one in front of it', () => {
    const cornea = mesh('cornea', 1);
    cornea.material.userData['faded'] = true;
    const iris = mesh('iris', -1);

    expect(click(cornea, iris)).toBe(iris);
    expect(click(cornea)).toBe(cornea);
  });
});
