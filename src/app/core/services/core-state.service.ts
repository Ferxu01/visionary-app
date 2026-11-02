import { Injectable, signal, WritableSignal } from '@angular/core';
import { Group } from '@core/models/group.model';
import { Question } from '@core/models/question.model';
import { Test, TestAssignment, TestResult } from '@core/models/test.model';
import { User } from '@core/models/user.model';
import { MOCK_GROUPS } from './mocks/groups.mock';
import { MOCK_QUESTIONS } from './mocks/questions.mock';
import { MOCK_TESTS, MOCK_TESTS_ASSIGNMENTS, MOCK_TESTS_RESULTS } from './mocks/tests.mock';
import { MOCK_USERS } from './mocks/users.mock';

interface EntityMap {
  USER: User;
  GROUP: Group;
  TEST: Test;
  TEST_ASSIGNMENT: TestAssignment;
  TEST_RESULT: TestResult;
  QUESTION: Question;
}

export type Entity = keyof EntityMap;

/**
 * Única fuente de verdad de los datos (simula la base de datos offline).
 * Es un servicio concreto que se INYECTA (no se hereda), para que todas las
 * capas compartan exactamente las mismas señales.
 */
@Injectable({ providedIn: 'root' })
export class CoreStateService {
  private readonly stores: { [K in Entity]: WritableSignal<EntityMap[K][]> } = {
    USER: signal(MOCK_USERS),
    GROUP: signal(MOCK_GROUPS),
    TEST: signal(MOCK_TESTS),
    TEST_ASSIGNMENT: signal(MOCK_TESTS_ASSIGNMENTS),
    TEST_RESULT: signal(MOCK_TESTS_RESULTS),
    QUESTION: signal(MOCK_QUESTIONS),
  };

  readonly users = this.stores.USER.asReadonly();
  readonly groups = this.stores.GROUP.asReadonly();
  readonly tests = this.stores.TEST.asReadonly();
  readonly testAssignments = this.stores.TEST_ASSIGNMENT.asReadonly();
  readonly testResults = this.stores.TEST_RESULT.asReadonly();
  readonly questions = this.stores.QUESTION.asReadonly();

  setStore<K extends Entity>(entity: K, value: EntityMap[K][]): void {
    this.stores[entity].set(value);
  }

  updateStore<K extends Entity>(
    entity: K,
    updateFn: (current: EntityMap[K][]) => EntityMap[K][],
  ): void {
    this.stores[entity].update(updateFn);
  }
}
