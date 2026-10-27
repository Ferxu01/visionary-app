import { Group } from '@core/models/group.model';
import { Test, TestAssignment, TestResult } from '@core/models/test.model';

export interface TestAssignmentStats {
  attempts: number;
  passedPercentage: number;
}

export interface PopulatedTestAssignment extends TestAssignment {
  test: Test | null;
  group: Group | null;
  results: TestResult[];
  stats: TestAssignmentStats;
}
