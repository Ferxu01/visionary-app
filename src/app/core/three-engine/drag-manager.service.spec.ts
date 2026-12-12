import { TestBed } from '@angular/core/testing';
import * as THREE from 'three';
import { DragManagerService } from './drag-manager.service';
import { EngineService } from './engine.service';
import { SelectionService } from './selection.service';

describe('DragManagerService', () => {
  const controls = { enabled: true };
  const canvas = document.createElement('canvas');
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 }) as DOMRect;

  beforeEach(() => {
    controls.enabled = true;
    const camera = new THREE.PerspectiveCamera();
    camera.position.z = 5;
    camera.updateMatrixWorld();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: EngineService,
          useValue: {
            getCamera: () => camera,
            getControls: () => controls,
            getDomElement: () => canvas,
          },
        },
      ],
    });
    const part = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
    part.updateMatrixWorld();
    TestBed.inject(SelectionService).setSelectedObject(part);
    TestBed.inject(DragManagerService).init(canvas);
  });

  const press = (x: number) =>
    canvas.dispatchEvent(new MouseEvent('pointerdown', { button: 0, clientX: x, clientY: 50 }));

  it('rotates the part only when the drag starts on it', () => {
    press(1);
    expect(controls.enabled).toBe(true);

    press(50);
    expect(controls.enabled).toBe(false);
  });

  it('gives the camera back when the gesture is cancelled', () => {
    press(50);
    window.dispatchEvent(new Event('pointercancel'));

    expect(controls.enabled).toBe(true);
  });
});
