import { getTestDeadline } from '@core/models/test.model';
import type { AssignmentMarksEvolution } from '@core/models/testAssignment.model';
import type { AssignmentCardView } from './test-mode.model';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** Prepara los datos de la tarjeta de un test asignado al alumno. */
export function buildAssignmentCard(
  assignment: AssignmentMarksEvolution,
  questionsCount: number,
  now: Date = new Date(),
): AssignmentCardView {
  const test = assignment.test;
  const deadline = test ? getTestDeadline(test) : null;
  const isExpired = deadline !== null && deadline.getTime() < now.getTime();
  const daysLeft =
    deadline && !isExpired
      ? Math.round((startOfDay(deadline) - startOfDay(now)) / MS_PER_DAY)
      : null;
  const attempts = assignment.attempts.length;

  return {
    id: assignment.id,
    title: test?.title ?? '',
    groupName: assignment.group?.name ?? null,
    section: test?.section ?? null,
    questionsCount,
    timeLimitMinutes: test?.timeLimitMinutes ?? null,
    deadline,
    isExpired,
    daysLeft,
    attempts,
    bestMark: assignment.bestMark,
    status: attempts === 0 && isExpired ? 'expired' : assignment.status,
  };
}

/** Orden de los pendientes: primero los que vencen antes; sin fecha después y vencidos al final. */
export function comparePendingCards(a: AssignmentCardView, b: AssignmentCardView): number {
  if (a.isExpired !== b.isExpired) return a.isExpired ? 1 : -1;
  const aTime = a.deadline?.getTime() ?? Number.POSITIVE_INFINITY;
  const bTime = b.deadline?.getTime() ?? Number.POSITIVE_INFINITY;
  if (aTime !== bTime) return aTime - bTime;
  return a.title.localeCompare(b.title);
}
