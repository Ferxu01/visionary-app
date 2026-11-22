import { type Question, QuestionType } from '@core/models/question.model';
import type { TestAssignment } from '@core/models/test.model';
import {
  countQuestionsByType,
  diffAssignments,
  groupIdsFingerprint,
  hasDuplicatedAnswers,
  hasErrorKind,
  isBlank,
  moveItem,
  isPastDate,
  questionsFingerprint,
  todayIsoDate,
  trueFalseLabelKey,
} from './test-form.util';

const TRUE_FALSE: Question = {
  id: 'q1',
  stem: '¿La córnea es transparente?',
  testId: 't1',
  teacherId: 'u1',
  type: QuestionType.TRUE_FALSE,
  rightAnswer: 'Verdadero',
  wrongAnswer1: 'Falso',
};

const MULTIPLE: Question = {
  id: 'q2',
  stem: '¿Qué capa contiene los fotorreceptores?',
  testId: 't1',
  teacherId: 'u1',
  type: QuestionType.MULTIPLE_OPTION,
  rightAnswer: 'Retina',
  wrongAnswer1: 'Esclera',
  wrongAnswer2: 'Coroides',
  wrongAnswer3: 'Iris',
};

function assignment(id: string, groupId: string): TestAssignment {
  return { id, testId: 't1', groupId, assignedAt: '2026-01-01T00:00:00.000Z' };
}

describe('test-form.util', () => {
  describe('todayIsoDate', () => {
    it('formats the local date with leading zeros', () => {
      expect(todayIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
    });
  });

  describe('isPastDate', () => {
    const SAVED = '2025-06-01';
    const TODAY = '2026-11-22';

    it('accepts an empty date (no deadline)', () => {
      expect(isPastDate('', SAVED, TODAY)).toBe(false);
    });

    it('accepts today and future dates', () => {
      expect(isPastDate('2026-11-22', SAVED, TODAY)).toBe(false);
      expect(isPastDate('2027-01-01', SAVED, TODAY)).toBe(false);
    });

    it('rejects past dates', () => {
      expect(isPastDate('2026-11-21', SAVED, TODAY)).toBe(true);
    });

    it('keeps the already saved date valid when editing', () => {
      expect(isPastDate(SAVED, SAVED, TODAY)).toBe(false);
    });
  });

  it('isBlank detects empty and whitespace-only text', () => {
    expect(isBlank('')).toBe(true);
    expect(isBlank('   ')).toBe(true);
    expect(isBlank(' a ')).toBe(false);
  });

  describe('hasDuplicatedAnswers', () => {
    it('accepts distinct answers and ignores empty ones', () => {
      expect(hasDuplicatedAnswers(['Retina', 'Iris', '', ''])).toBe(false);
    });

    it('flags duplicates ignoring case and spaces', () => {
      expect(hasDuplicatedAnswers(['Retina', ' retina ', 'Iris'])).toBe(true);
    });
  });

  it('hasErrorKind finds an error by kind', () => {
    expect(hasErrorKind([{ kind: 'required' }, { kind: 'pastDate' }], 'pastDate')).toBe(true);
    expect(hasErrorKind([{ kind: 'required' }], 'pastDate')).toBe(false);
  });

  it('maps true/false literals to translation keys', () => {
    expect(trueFalseLabelKey('Verdadero')).toBe('TRUE');
    expect(trueFalseLabelKey('Falso')).toBe('FALSE');
  });

  describe('diffAssignments', () => {
    it('keeps unchanged assignments and only adds or removes the differences', () => {
      const current = [assignment('a1', 'g1'), assignment('a2', 'g2')];
      const changes = diffAssignments(current, ['g2', 'g3']);
      expect(changes.groupIdsToAssign).toEqual(['g3']);
      expect(changes.assignmentsToRemove.map((a) => a.id)).toEqual(['a1']);
    });

    it('does nothing when the selection is the same', () => {
      const changes = diffAssignments([assignment('a1', 'g1')], ['g1']);
      expect(changes.groupIdsToAssign).toEqual([]);
      expect(changes.assignmentsToRemove).toEqual([]);
    });
  });

  describe('questionsFingerprint', () => {
    it('changes when a question is edited even if the count is the same', () => {
      const edited = { ...MULTIPLE, stem: 'Otro enunciado' };
      expect(questionsFingerprint([TRUE_FALSE, MULTIPLE])).not.toBe(
        questionsFingerprint([TRUE_FALSE, edited]),
      );
    });

    it('changes when questions are reordered', () => {
      expect(questionsFingerprint([TRUE_FALSE, MULTIPLE])).not.toBe(
        questionsFingerprint([MULTIPLE, TRUE_FALSE]),
      );
    });

    it('ignores the test and teacher ids', () => {
      expect(questionsFingerprint([TRUE_FALSE])).toBe(
        questionsFingerprint([{ ...TRUE_FALSE, testId: '', teacherId: 'u2' }]),
      );
    });
  });

  it('groupIdsFingerprint ignores order', () => {
    expect(groupIdsFingerprint(['g2', 'g1'])).toBe(groupIdsFingerprint(['g1', 'g2']));
  });

  describe('moveItem', () => {
    it('moves an item to the new position', () => {
      expect(moveItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
    });

    it('returns a copy when out of bounds', () => {
      const items = ['a', 'b'];
      const moved = moveItem(items, 0, 5);
      expect(moved).toEqual(items);
      expect(moved).not.toBe(items);
    });
  });

  it('counts questions by type', () => {
    expect(countQuestionsByType([TRUE_FALSE, MULTIPLE, MULTIPLE])).toEqual({
      [QuestionType.TRUE_FALSE]: 1,
      [QuestionType.MULTIPLE_OPTION]: 2,
      [QuestionType.MODEL_SELECTION]: 0,
    });
  });
});
