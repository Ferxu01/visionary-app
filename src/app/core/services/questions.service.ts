import { inject, Injectable } from '@angular/core';
import { Question } from '@core/models/question.model';
import { Test } from '@core/models/test.model';
import { CoreStateService } from './core-state.service';
import { PermissionService } from './roles/permission.service';

@Injectable({ providedIn: 'root' })
export class QuestionsService {
  private readonly state = inject(CoreStateService);
  private readonly permissionService = inject(PermissionService);

  getQuestion(id: Question['id']): Question | null {
    const question = this.state.questions().find((q) => q.id === id);
    return question ?? null;
  }

  addQuestion(question: Question): void {
    const test = this.state.tests().find((t) => t.id === question.testId);
    if (!test || !this.permissionService.canOn('tests:manage', test.teacherId)) return;
    if (!this.canManage(question)) return;
    this.state.updateStore('QUESTION', (questions) => [...questions, question]);
  }

  editQuestion(id: Question['id'], data: Partial<Question>): Question | null {
    const current = this.getQuestion(id);
    if (!current || !this.canManage(current)) return null;

    this.state.updateStore('QUESTION', (questions) =>
      questions.map((q) =>
        q.id === id ? ({ ...q, ...data, teacherId: q.teacherId } as Question) : q,
      ),
    );
    return this.getQuestion(id);
  }

  deleteQuestion(id: Question['id']): boolean {
    const current = this.getQuestion(id);
    if (!current || !this.canManage(current)) return false;

    this.state.updateStore('QUESTION', (questions) => questions.filter((q) => q.id !== id));
    return true;
  }

  deleteQuestionsByTest(testId: Test['id']): void {
    this.state.updateStore('QUESTION', (questions) =>
      questions.filter((q) => q.testId !== testId || !this.canManage(q)),
    );
  }

  getQuestionsByTest(testId: Test['id']): Question[] {
    return this.state.questions().filter((q) => q.testId === testId);
  }

  private canManage(question: Question): boolean {
    return this.permissionService.canOn('tests:manage', question.teacherId);
  }
}
