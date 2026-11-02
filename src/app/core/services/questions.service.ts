import { inject, Injectable } from '@angular/core';
import { Question } from '@core/models/question.model';
import { Test } from '@core/models/test.model';
import { ApiResponse, mapApiData } from '../models/http.model';
import { CoreStateService } from './core-state.service';

@Injectable({ providedIn: 'root' })
export class QuestionsService {
  private readonly state = inject(CoreStateService);

  getQuestions(): ApiResponse<Question> {
    return mapApiData(this.state.questions());
  }

  getQuestion(id: Question['id']): Question | null {
    const question = this.state.questions().find((q) => q.id === id);
    return question ?? null;
  }

  addQuestion(question: Question): void {
    this.state.updateStore('QUESTION', (questions) => [...questions, question]);
  }

  editQuestion(id: Question['id'], data: Partial<Question>): Question | null {
    this.state.updateStore('QUESTION', (questions) =>
      questions.map((q) => (q.id === id ? ({ ...q, ...data } as Question) : q)),
    );
    return this.getQuestion(id);
  }

  deleteQuestion(id: Question['id']): boolean {
    this.state.updateStore('QUESTION', (questions) => questions.filter((q) => q.id !== id));
    return true;
  }

  deleteQuestionsByTest(testId: Test['id']): void {
    this.state.updateStore('QUESTION', (questions) => questions.filter((q) => q.testId !== testId));
  }

  getQuestionsByTest(testId: Test['id']): Question[] {
    return this.state.questions().filter((q) => q.testId === testId);
  }
}
