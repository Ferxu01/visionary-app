import {
  computeDistanceLimits,
  isPartShown,
  toggleInSet,
  zoomDistance,
} from './model-3d-test.util';

describe('model-3d-test utils', () => {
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
});
