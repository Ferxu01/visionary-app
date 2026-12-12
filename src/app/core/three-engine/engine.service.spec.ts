import { TestBed } from '@angular/core/testing';
import * as THREE from 'three';
import { GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EngineService } from './engine.service';

describe('EngineService focus view', () => {
  afterEach(() => vi.restoreAllMocks());

  it('forgets the view saved before focusing when another model loads', () => {
    const download = vi
      .spyOn(THREE.FileLoader.prototype, 'load')
      .mockImplementation((_url, onLoad) => onLoad?.(new ArrayBuffer(0)));
    vi.spyOn(GLTFLoader.prototype, 'parse').mockImplementation((_data, _path, onLoad) =>
      onLoad({ scene: new THREE.Group() } as unknown as GLTF),
    );
    const engine = TestBed.inject(EngineService);
    // Sin WebGL en jsdom: se sustituye lo que `init` crearía.
    Object.assign(engine, {
      scene: new THREE.Scene(),
      camera: new THREE.PerspectiveCamera(),
      controls: { target: new THREE.Vector3(), update: vi.fn(), dispose: vi.fn() },
    });
    engine.loadModel('Sin Corte');
    engine.storePreFocusCameraState();
    engine.loadModel('Sagital');
    const animate = vi.spyOn(engine, 'animateTransform');

    engine.resetFocus();

    expect(animate).not.toHaveBeenCalled();
    expect(engine.isFocused()).toBe(false);

    engine.loadModel('Sin Corte');
    expect(download).toHaveBeenCalledTimes(2);
  });
});
