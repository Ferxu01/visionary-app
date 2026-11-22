import { FormControl, FormGroup } from '@angular/forms';
import { type Question, QuestionType } from '@core/models/question.model';
import type { TestAssignment } from '@core/models/test.model';
import {
  countQuestionsByType,
  diffAssignments,
  distinctAnswersValidator,
  groupIdsFingerprint,
  moveItem,
  notBeforeTodayValidator,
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

  describe('notBeforeTodayValidator', () => {
    const validator = notBeforeTodayValidator(
      () => '2025-06-01',
      () => '2026-11-22',
    );

    it('accepts an empty date (no deadline)', () => {
      expect(validator(new FormControl(''))).toBeNull();
    });

    it('accepts today and future dates', () => {
      expect(validator(new FormControl('2026-11-22'))).toBeNull();
      expect(validator(new FormControl('2027-01-01'))).toBeNull();
    });

    it('rejects past dates', () => {
      expect(validator(new FormControl('2026-11-21'))).toEqual({ pastDate: true });
    });

    it('keeps the already saved date valid when editing', () => {
      expect(validator(new FormControl('2025-06-01'))).toBeNull();
    });
  });

  describe('distinctAnswersValidator', () => {
    const names = ['a', 'b', 'c'];
    const build = (a: string, b: string, c: string) =>
      new FormGroup(
        { a: new FormControl(a), b: new FormControl(b), c: new FormControl(c) },
        { validators: distinctAnswersValidator(names) },
      );

    it('accepts distinct answers and ignores empty ones', () => {
      expect(build('Retina', 'Iris', '').errors).toBeNull();
    });

    it('flags duplicates ignoring case and spaces', () => {
      expect(build('Retina', ' retina ', 'Iris').errors).toEqual({ duplicatedAnswers: true });
    });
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
