import { Group } from './group.model';
import { Teacher, User } from './user.model';

export interface Test {
  id: string;
  title: string;
  section: string | null;
  numQuestions: number;
  teacherId: Teacher['id'];
  date: string;
  // creationDate: string;
}

export interface TestAssignment {
  id: string;
  testId: Test['id'];
  groupId: Group['id'];
  assignedAt: string;
}

export interface TestResult {
  id: string;
  assignmentId: TestAssignment['id'];
  userId: User['id'];
  testId: Test['id'];
  mark: number;
  wrongQuestions: number;
  notAnsweredQuestions: number;
  completionDate: string;
}
