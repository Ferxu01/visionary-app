import * as THREE from 'three';
import {
  applyVisibility,
  arrangeParts,
  cloneModel,
  fadeOthers,
  FADED_OPACITY,
  findPart,
  fitView,
  meshesOf,
  orbitView,
  computeDistanceLimits,
  isPartShown,
  toggleInSet,
  zoomDistance,
} from './model.util';

describe('viewer model utils', () => {
  const mesh = (name: string) => {
    const result = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshStandardMaterial());
    result.name = name;
    return result;
  };
  const createModel = () => {
    const lens = new THREE.Group().add(mesh('cristalino_1'), mesh('cristalino_2'));
    lens.name = 'Cristalino';
    return new THREE.Group().add(lens, mesh('iris'));
  };
  const opacity = (object: THREE.Object3D) =>
    (meshesOf(object)[0].material as THREE.Material).opacity;

  it('returns the whole group of a part made of several meshes', () => {
    const model = createModel();
    expect(findPart(model, 'cristalino')).toBe(model.children[0]);
    expect(findPart(model, 'retina')).toBeNull();
    expect(meshesOf(model.children[0])).toHaveLength(2);
  });

  it('frames the model looking at its center', () => {
    const view = fitView(mesh('ojo'));
    expect(view.target).toEqual([0, 0, 0]);
    expect(view.position[2]).toBeGreaterThan(2);
    expect(view.radius).toBeCloseTo(Math.sqrt(3));
  });

  it('separates the parts and puts back the ones moved by hand', () => {
    const model = cloneModel(createModel());
    const iris = findPart(model, 'iris')!;

    arrangeParts(model, { iris: new THREE.Vector3(0, 0, 2) }, true, 0);
    expect(iris.position.z).toBe(2);

    findPart(model, 'cristalino')!.position.x = 5;
    arrangeParts(model, { iris: new THREE.Vector3(0, 0, 2) }, false, 0);
    expect(iris.position.z).toBe(0);
    expect(findPart(model, 'cristalino')!.position.x).toBe(0);
  });

  it('fades the other parts without touching the cached model', () => {
    const source = createModel();
    const model = cloneModel(source);

    fadeOthers(model, findPart(model, 'iris'), 0);
    expect(opacity(findPart(model, 'cristalino')!)).toBeCloseTo(FADED_OPACITY);
    expect(opacity(findPart(model, 'iris')!)).toBe(1);
    expect(opacity(source)).toBe(1);

    fadeOthers(model, null, 0);
    expect(opacity(findPart(model, 'cristalino')!)).toBe(1);
  });

  it('hides hidden parts and every part but the isolated one', () => {
    const model = createModel();
    const visible = () => meshesOf(model).map((item) => item.visible);

    applyVisibility(model, ['cristalino', 'iris'], new Set(['iris']), null);
    expect(visible()).toEqual([true, true, false]);

    applyVisibility(model, ['cristalino', 'iris'], new Set(), 'iris');
    expect(visible()).toEqual([false, false, true]);
  });
});

describe('viewer view utils', () => {
  describe('distance limits', () => {
    it('lets the camera get close to the model without going through it', () => {
      const limits = computeDistanceLimits(2, 10);
      expect(limits.min).toBeCloseTo(0.3);
      expect(limits.max).toBe(30);
    });

    it('leaves room to see the parts fully separated', () => {
      expect(computeDistanceLimits(2, 4, 8).max).toBe(30);
    });

    it('clamps each zoom step to the limits', () => {
      const limits = { min: 1, max: 10 };
      expect(zoomDistance(5, 0.8, limits)).toBe(4);
      expect(zoomDistance(1.1, 0.8, limits)).toBe(1);
      expect(zoomDistance(9, 1.25, limits)).toBe(10);
    });
  });

  describe('visibility', () => {
    it('hides hidden parts and every part but the isolated one', () => {
      const hidden = new Set(['iris']);
      expect(isPartShown('iris', hidden, null)).toBe(false);
      expect(isPartShown('cornea', hidden, null)).toBe(true);
      expect(isPartShown('cornea', new Set(), 'iris')).toBe(false);
      expect(isPartShown('iris', new Set(), 'iris')).toBe(true);
      // Una pieza oculta sigue oculta aunque se aísle.
      expect(isPartShown('iris', hidden, 'iris')).toBe(false);
    });

    it('toggles an id without mutating the original set', () => {
      const ids = new Set(['iris']);
      expect([...toggleInSet(ids, 'cornea')]).toEqual(['iris', 'cornea']);
      expect([...toggleInSet(ids, 'iris')]).toEqual([]);
      expect([...ids]).toEqual(['iris']);
    });
  });

  it('orbits the fitted view around the vertical axis', () => {
    const view = orbitView({ position: [1, 2, 5], target: [1, 2, 1], radius: 3 }, 90, 0.5);

    expect(view.position[0]).toBeCloseTo(3);
    expect(view.position[1]).toBeCloseTo(2);
    expect(view.position[2]).toBeCloseTo(1);
    expect(view.target).toEqual([1, 2, 1]);
  });
});
