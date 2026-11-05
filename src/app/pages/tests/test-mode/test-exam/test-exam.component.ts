import { KeyValuePipe } from '@angular/common';
import { Component, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TestsService } from '@core/services/tests.service';
import { TranslocoPipe } from '@jsverse/transloco';
import { Test } from 'app/core/models/test.model';
import {
  TestResult,
  TestResultsComponent,
} from '../components/test-results/test-results.component';
import { formatearPreguntas, ProcessedQuestion } from '../test-formatter.util';
import { TestWorkflowState } from '../test-mode.model';

export interface UserAnswer {
  questionText: string;
  selectedOptionKey: string;
  selectedOptionText: string;
}

@Component({
  selector: 'app-test-exam',
  templateUrl: './test-exam.component.html',
  imports: [RouterLink, KeyValuePipe, TranslocoPipe, TestResultsComponent],
})
export class TestExamComponent {
  private readonly testsService = inject(TestsService);

  protected readonly questionsPerSection = 2; // 10
  readonly id = input<Test['id']>();

  protected readonly examStatus = signal<TestWorkflowState>('WAITING');
  protected readonly testResults = signal<TestResult | null>(null);

  protected readonly questions = signal<ProcessedQuestion[]>([]);

  protected readonly hasPagination = computed(
    () => this.questions().length > this.questionsPerSection,
  );

  protected readonly testData = computed(() => {
    const testId = this.id();
    if (!testId) return null;
    return this.testsService.getTest(testId);
  });

  protected readonly totalSections = computed<number>(() =>
    Math.ceil(this.questions().length / this.questionsPerSection),
  );

  // protected readonly currentQuestionIndex = signal(0);
  protected readonly currentQuestionIndex = linkedSignal({
    source: this.questions,
    computation: () => 0,
  });

  // protected readonly userAnswers = signal<(UserAnswer | null)[]>([]);
  protected readonly userAnswers = linkedSignal({
    source: this.questions,
    computation: (newQuestions) => new Array(newQuestions.length).fill(null),
  });

  protected readonly currentSectionIndex = computed(() =>
    Math.floor(this.currentQuestionIndex() / this.questionsPerSection),
  );

  protected readonly currentQuestion = computed<ProcessedQuestion | null>(
    () => this.questions()[this.currentQuestionIndex()] ?? null,
  );

  protected readonly currentSectionQuestions = computed(() => {
    const startIndex = this.currentSectionIndex() * this.questionsPerSection;
    return this.questions().slice(startIndex, startIndex + this.questionsPerSection);
  });

  protected readonly answerEvaluation = computed(() => {
    const currentAnswer = this.userAnswers()[this.currentQuestionIndex()];
    const activeQuestion = this.currentQuestion();

    return {
      isAnswered: !!currentAnswer,
      selectedKey: currentAnswer?.selectedOptionKey ?? null,
      correctKey: activeQuestion?.correctKey ?? null,
    };
  });

  constructor() {
    effect(() => {
      const testId = this.id();
      if (!testId) return;
      this.loadExamQuestions(testId);
    });
  }

  private goToTestInfo(): void {
    this.examStatus.set('WAITING');
  }

  protected beginTest(): void {
    this.examStatus.set('IN_PROGRESS');
  }

  protected finishTest(): void {
    this.examStatus.set('COMPLETED');
  }

  protected retryTest(): void {
    this.resetTest();
    this.beginTest();
  }

  protected resetFullTest(): void {
    this.resetTest();
    this.goToTestInfo();
  }

  protected goToNextQuestion(): void {
    this.currentQuestionIndex.update((idx) => idx + 1);
  }

  protected goToPreviousQuestion(): void {
    this.currentQuestionIndex.update((idx) => idx - 1);
  }

  protected handleAnswerSelection(questionIndex: number, optionKey: string): void {
    this.userAnswers.update((currentAnswers) => {
      const clonedAnswers = [...currentAnswers];
      const existingAnswer = clonedAnswers[questionIndex];

      if (existingAnswer?.selectedOptionKey === optionKey) {
        clonedAnswers[questionIndex] = null; // Toggle off
        return clonedAnswers;
      }

      const currentQuestionData = this.questions()[questionIndex];
      if (!currentQuestionData) return currentAnswers;

      clonedAnswers[questionIndex] = {
        questionText: currentQuestionData.stem,
        selectedOptionKey: optionKey,
        selectedOptionText: currentQuestionData.answers[optionKey] ?? '',
      };

      return clonedAnswers;
    });
  }

  protected isQuestionSelected(index: number): boolean {
    return this.currentQuestionIndex() === index;
  }

  protected isQuestionAnswered(index: number): boolean {
    return this.userAnswers()[index] !== null;
  }

  protected navigateSection(direction: 1 | -1): void {
    const targetSection = this.currentSectionIndex() + direction;
    const isValidSection = targetSection >= 0 && targetSection < this.totalSections();
    if (!isValidSection) return;

    this.currentQuestionIndex.set(targetSection * this.questionsPerSection);
  }

  protected goToQuestion(index: number): void {
    const isValidIndex = index >= 0 && index < this.questions().length;
    if (!isValidIndex) return;

    this.currentQuestionIndex.set(index);
  }

  protected handleTestResults(testResults: TestResult) {
    this.testResults.set(testResults);
    this.sendTestResponse();
  }

  // --- Private Helpers & Error Handling ---

  private loadExamQuestions(testId: Test['id']): void {
    const rawQuestions = this.testsService.getTestQuestions(testId);
    const formattedQuestions = formatearPreguntas(rawQuestions);

    this.questions.set(formattedQuestions);
    // this.resetTest();
  }

  private sendTestResponse(): void {
    const test = this.testData();
    if (!test) return;

    const testResults = this.testResults();
    if (!testResults) return;

    const answersPayload = this.buildAnswersPayload();
    const { mark, wrongAnsweredQuestions, notAnsweredQuestions } = testResults;
    this.testsService.sendTestResponses(test.id, {
      mark,
      wrongAnsweredQuestions,
      notAnsweredQuestions,
      respuestas: answersPayload,
    });
  }

  private buildAnswersPayload() {
    return this.userAnswers()
      .map((answer, index) => {
        if (!answer) return null;
        return {
          idPregunta: this.questions()[index].id,
          ...answer,
        };
      })
      .filter((item) => item !== null);
  }

  private resetTest(): void {
    this.userAnswers.set(new Array(this.questions().length).fill(null));
    this.currentQuestionIndex.set(0);
  }
}
