import { Component, computed, effect, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { UserAnswer } from '../../test-exam/test-exam.component';
import { ProcessedQuestion } from '../../test-formatter.util';

export interface TestResult {
  mark: number;
  rightAnsweredQuestions: number;
  wrongAnsweredQuestions: number;
  notAnsweredQuestions: number;
}

const MAX_SCORE = 10;

@Component({
  selector: 'app-test-results',
  templateUrl: './test-results.component.html',
  imports: [TranslocoPipe],
})
export class TestResultsComponent {
  readonly questions = input.required<ProcessedQuestion[]>();
  readonly testAnswers = input.required<(UserAnswer | null)[]>();

  readonly testResults = output<TestResult>();

  private readonly answeredQuestionsCount = computed(
    () => this.testAnswers().filter((answer) => answer !== null).length,
  );

  protected readonly examScore = computed(() => {
    const questions = this.questions();
    if (!questions.length) return 0;

    const rightAnsweredQuestions = this.rightAnsweredQuestionsCount();
    const rawScore = (rightAnsweredQuestions / questions.length) * MAX_SCORE;
    return Math.round(rawScore * 100) / 100;
  });

  protected readonly rightAnsweredQuestionsCount = computed(() => {
    const answers = this.testAnswers();
    const questions = this.questions();

    return answers.reduce((count, answer, index) => {
      if (!answer) return count;
      const isCorrect = answer.selectedOptionKey === questions[index].correctKey;
      return isCorrect ? count + 1 : count;
    }, 0);
  });

  protected readonly failedQuestionsCount = computed(() => {
    const answers = this.testAnswers();
    const questions = this.questions();

    return answers.reduce((count, answer, index) => {
      if (!answer) return count;
      const isIncorrect = answer.selectedOptionKey !== questions[index].correctKey;
      return isIncorrect ? count + 1 : count;
    }, 0);
  });

  protected readonly unansweredQuestionsCount = computed(
    () => this.questions().length - this.answeredQuestionsCount(),
  );

  constructor() {
    effect(() => {
      const questions = this.questions();
      if (!questions.length) return;

      const results: TestResult = {
        mark: this.examScore(),
        rightAnsweredQuestions: this.rightAnsweredQuestionsCount(),
        wrongAnsweredQuestions: this.failedQuestionsCount(),
        notAnsweredQuestions: this.unansweredQuestionsCount(),
      };

      this.testResults.emit(results);
    });
  }
}
