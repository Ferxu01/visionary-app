import {
  clearTestProgress,
  loadTestProgress,
  saveTestProgress,
  type TestProgress,
} from './test-progress.storage';

const PROGRESS: TestProgress = {
  questions: [
    { id: 'q1', stem: '¿?', kind: 'choice', options: [{ key: 'a', text: 'Sí' }], correctKey: 'a' },
    {
      id: 'q2',
      stem: '3D',
      kind: 'model',
      modelType: 'Sagital',
      showPartNames: false,
      correctKey: 'retina',
    },
  ],
  answers: { q1: 'a' },
  flagged: ['q2'],
  currentIndex: 1,
  startedAt: 1_700_000_000_000,
};

describe('test-progress.storage', () => {
  beforeEach(() => sessionStorage.clear());

  it('saves, restores and clears an attempt', () => {
    saveTestProgress('a1:u1', PROGRESS);
    expect(loadTestProgress('a1:u1')).toEqual(PROGRESS);

    clearTestProgress('a1:u1');
    expect(loadTestProgress('a1:u1')).toBeNull();
  });

  it('ignores corrupted or invalid data', () => {
    sessionStorage.setItem('test-progress:bad-json', '{');
    sessionStorage.setItem('test-progress:bad-shape', JSON.stringify({ questions: 'x' }));

    expect(loadTestProgress('bad-json')).toBeNull();
    expect(loadTestProgress('bad-shape')).toBeNull();
  });

  it('clamps the current question index to the available questions', () => {
    saveTestProgress('a1:u1', { ...PROGRESS, currentIndex: 99 });

    expect(loadTestProgress('a1:u1')?.currentIndex).toBe(1);
  });
});
