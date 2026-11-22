import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { EyePart } from '@core/three-engine/three-engine.model';
import { getPartCandidates, pickVisiblePart, resolvePart } from './model-part-picker.util';

const SELECTABLE: readonly EyePart[] = ['cornea', 'iris', 'pupila', 'cristalino'];

function mesh(name: string, opacity = 1): THREE.Mesh {
  const material = new THREE.MeshBasicMaterial({ transparent: opacity < 1, opacity });
  const object = new THREE.Mesh(new THREE.BufferGeometry(), material);
  object.name = name;
  return object;
}

function hits(...objects: THREE.Object3D[]): THREE.Intersection[] {
  return objects.map((object, index) => ({ object, distance: index, point: new THREE.Vector3() }));
}

describe('model-part-picker utils', () => {
  it('resolves a part from the mesh or from its parent group', () => {
    const group = new THREE.Group();
    group.name = 'cristalino';
    const primitive = mesh('mesh_2_1');
    group.add(primitive);

    expect(resolvePart(mesh('Iris'), SELECTABLE)).toBe('iris');
    expect(resolvePart(primitive, SELECTABLE)).toBe('cristalino');
    expect(resolvePart(mesh('ojo'), SELECTABLE)).toBeNull();
  });

  it('lists each part once, front to back, skipping hidden objects', () => {
    const hidden = mesh('pupila');
    hidden.visible = false;
    const iris = mesh('iris');

    const candidates = getPartCandidates(
      hits(mesh('cornea', 0.17), hidden, iris, iris, mesh('ojo')),
      SELECTABLE,
    );

    expect(candidates).toEqual([
      { part: 'cornea', seeThrough: true },
      { part: 'iris', seeThrough: false },
    ]);
  });

  it('picks the first opaque part instead of a see-through one in front', () => {
    expect(
      pickVisiblePart([
        { part: 'cornea', seeThrough: true },
        { part: 'pupila', seeThrough: false },
      ]),
    ).toBe('pupila');
    expect(pickVisiblePart([{ part: 'cornea', seeThrough: true }])).toBe('cornea');
    expect(pickVisiblePart([])).toBeNull();
  });
});
