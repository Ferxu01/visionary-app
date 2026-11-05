import { KeyValuePipe } from '@angular/common';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TestsService } from '@core/services/tests.service';
import { TranslocoPipe } from '@jsverse/transloco';
import { TestResultsComponent } from '../components/test-results/test-results.component';
import { formatearPreguntas, ProcessedQuestion } from '../test-formatter.util';
import { TestWorkflowState } from '../test-mode.model';

@Component({
  selector: 'app-test-practice',
  templateUrl: './test-practice.component.html',
  imports: [RouterLink, KeyValuePipe, TranslocoPipe, TestResultsComponent],
})
export class TestPracticeComponent {
  private readonly testsService = inject(TestsService);

  protected readonly questionsPerSection = 2; // 10
  protected readonly examStatus = signal<TestWorkflowState>('WAITING');
  protected readonly selectedQuestionCount = signal(10);

  protected readonly questions = signal<ProcessedQuestion[]>([]);

  protected readonly hasPagination = computed(
    () => this.questions().length > this.questionsPerSection,
  );

  protected readonly totalSections = computed(() =>
    Math.ceil(this.questions().length / this.questionsPerSection),
  );

  protected readonly currentQuestionIndex = linkedSignal({
    source: this.questions,
    computation: () => 0,
  });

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

  // --- Public Workflow Actions ---

  protected setQuestionCount(count: number): void {
    this.selectedQuestionCount.set(count);
  }

  protected beginTest(): void {
    this.loadPracticeQuestions();
    this.examStatus.set('IN_PROGRESS');
  }

  protected finishTest(): void {
    this.examStatus.set('COMPLETED');
  }

  protected retryTest(): void {
    this.loadPracticeQuestions();
    this.resetTest();
    this.beginTest();
  }

  protected resetFullTest(): void {
    this.resetTest();
    this.examStatus.set('WAITING');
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

  private loadPracticeQuestions(): void {
    const count = this.selectedQuestionCount();
    const rawQuestions = this.testsService.getRandomQuestions(count);
    if (!rawQuestions.length) return;

    const formattedQuestions = formatearPreguntas(rawQuestions);
    this.questions.set(formattedQuestions);
  }

  private resetTest(): void {
    this.userAnswers.set(new Array(this.questions().length).fill(null));
    this.currentQuestionIndex.set(0);
  }
}
