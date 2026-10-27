import { Test, TestAssignment, TestResult } from '@core/models/test.model';

export const MOCK_TESTS: Test[] = [
  {
    id: 't1',
    title: 'Test A - Anatomía 3D',
    section: 'Section Ankle 1',
    numQuestions: 10,
    teacherId: '2',
    creationDate: '',
  },
  {
    id: 't2',
    title: 'Test B - Radiología',
    section: 'Diagnóstico por Imagen',
    numQuestions: 15,
    teacherId: '3',
    creationDate: '',
  },
  {
    id: 't3',
    title: 'Test C - Neurocirugía',
    section: 'NZeurología Avanzada',
    numQuestions: 10,
    teacherId: 'usr_123456',
    creationDate: '',
  },
];

export const MOCK_TESTS_ASSIGNMENTS: TestAssignment[] = [
  { id: 'a1', testId: 't1', groupId: 'g1', assignedAt: '2025-01-15T10:00:00Z' },
  { id: 'a2', testId: 't2', groupId: 'g1', assignedAt: '2025-01-16T09:00:00Z' },
];

export const MOCK_TESTS_RESULTS: TestResult[] = [
  {
    id: 'r1',
    assignmentId: 'a1',
    userId: 'u1',
    testId: '1',
    mark: 8.5,
    wrongQuestions: 1,
    notAnsweredQuestions: 0,
    completionDate: '2025-01-15T11:30:00Z',
  },
  {
    id: 'r2',
    assignmentId: 'a1',
    userId: 'u2',
    testId: '1',
    mark: 6.0,
    wrongQuestions: 3,
    notAnsweredQuestions: 1,
    completionDate: '2025-01-15T12:00:00Z',
  },
];
