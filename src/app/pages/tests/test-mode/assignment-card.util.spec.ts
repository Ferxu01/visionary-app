import type { Test } from '@core/models/test.model';
import type { AssignmentMarksEvolution } from '@core/models/testAssignment.model';
import { buildAssignmentCard, comparePendingCards } from './assignment-card.util';

const NOW = new Date(2026, 10, 22, 10, 0, 0); // 22/11/2026 10:00 (hora local)

function makeAssignment(
  testOverrides: Partial<Test> = {},
  attempts: AssignmentMarksEvolution['attempts'] = [],
): AssignmentMarksEvolution {
  const bestMark = attempts.length ? Math.max(...attempts.map((a) => a.mark)) : null;
  return {
    id: 'a1',
    test: {
      id: 't1',
      title: 'Anatomía',
      section: 'Ojo',
      numQuestions: 10,
      teacherId: 'u1',
      date: '',
      timeLimitMinutes: null,
      showCorrectAnswers: true,
      ...testOverrides,
    },
    group: { id: 'g1', name: 'Grupo A', subject: 'Anatomía', teacherId: 'u1', students: [] },
    attempts,
    bestMark,
    status: bestMark === null ? 'pending' : bestMark >= 5 ? 'passed' : 'failed',
  };
}

describe('buildAssignmentCard', () => {
  it('computes the days left until the deadline', () => {
    const card = buildAssignmentCard(makeAssignment({ date: '2026-11-24' }), 8, NOW);

    expect(card.daysLeft).toBe(2);
    expect(card.isExpired).toBe(false);
    expect(card.status).toBe('pending');
    expect(card.questionsCount).toBe(8);
  });

  it('treats the deadline day as still open', () => {
    const card = buildAssignmentCard(makeAssignment({ date: '2026-11-22' }), 1, NOW);

    expect(card.isExpired).toBe(false);
    expect(card.daysLeft).toBe(0);
  });

  it('marks as expired a test past its deadline without attempts', () => {
    const card = buildAssignmentCard(makeAssignment({ date: '2026-11-01' }), 1, NOW);

    expect(card.isExpired).toBe(true);
    expect(card.daysLeft).toBeNull();
    expect(card.status).toBe('expired');
  });

  it('keeps the passed/failed status once there are attempts', () => {
    const attempts = [{ id: 'r1', mark: 7, completionDate: '2026-10-01T10:00:00Z' }];
    const card = buildAssignmentCard(makeAssignment({ date: '2026-11-01' }, attempts), 1, NOW);

    expect(card.status).toBe('passed');
    expect(card.bestMark).toBe(7);
  });

  it('sorts pending cards by closest deadline, undated next and expired last', () => {
    const soon = buildAssignmentCard(makeAssignment({ date: '2026-11-23', title: 'B' }), 1, NOW);
    const later = buildAssignmentCard(makeAssignment({ date: '2026-12-20', title: 'A' }), 1, NOW);
    const undated = buildAssignmentCard(makeAssignment({ title: 'C' }), 1, NOW);
    const expired = buildAssignmentCard(makeAssignment({ date: '2026-01-01', title: 'D' }), 1, NOW);

    const sorted = [expired, undated, later, soon].sort(comparePendingCards);

    expect(sorted.map((card) => card.title)).toEqual(['B', 'A', 'C', 'D']);
  });
});
