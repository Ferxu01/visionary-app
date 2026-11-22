import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { IconService } from '@core/services/icon.service';
import { provideTransloco, type Translation, type TranslocoLoader } from '@jsverse/transloco';
import { of } from 'rxjs';
import type { ProcessedQuestion, TestSubmission } from '../../test-mode.model';
import { TestRunnerComponent } from './test-runner.component';

class EmptyLoader implements TranslocoLoader {
  getTranslation() {
    return of<Translation>({});
  }
}

const QUESTIONS: ProcessedQuestion[] = [
  {
    id: 'q1',
    stem: 'Primera pregunta',
    kind: 'choice',
    options: [
      { key: 'a', text: 'Iris' },
      { key: 'b', text: 'Córnea' },
    ],
    correctKey: 'b',
  },
  {
    id: 'q2',
    stem: 'Segunda pregunta',
    kind: 'choice',
    options: [
      { key: 'a', text: 'Retina' },
      { key: 'b', text: 'Fóvea' },
    ],
    correctKey: 'a',
  },
];

describe('TestRunnerComponent', () => {
  let fixture: ComponentFixture<TestRunnerComponent>;
  let submissions: TestSubmission[];

  function element(): HTMLElement {
    return fixture.nativeElement;
  }

  function buttonWithText(text: string): HTMLButtonElement | undefined {
    return Array.from(element().querySelectorAll('button')).find((button) =>
      button.textContent?.includes(text),
    );
  }

  async function render(
    inputs: Record<string, unknown> = {},
    waitUntilStable = true,
  ): Promise<void> {
    TestBed.configureTestingModule({
      imports: [TestRunnerComponent],
      providers: [
        provideRouter([]),
        // Los iconos se piden por HTTP: se sustituyen para no dejar peticiones pendientes.
        { provide: IconService, useValue: { get: () => of('') } },
        provideTransloco({
          config: { availableLangs: ['es'], defaultLang: 'es' },
          loader: EmptyLoader,
        }),
      ],
    });
    fixture = TestBed.createComponent(TestRunnerComponent);
    fixture.componentRef.setInput('title', 'Anatomía');
    fixture.componentRef.setInput('mode', 'exam');
    fixture.componentRef.setInput('questions', QUESTIONS);
    fixture.componentRef.setInput('startedAt', Date.now());
    Object.entries(inputs).forEach(([name, value]) => fixture.componentRef.setInput(name, value));

    submissions = [];
    fixture.componentInstance.submitted.subscribe((submission) => submissions.push(submission));
    // Con temporizadores simulados `whenStable` no se resuelve: basta con un ciclo de detección.
    if (waitUntilStable) {
      await fixture.whenStable();
    } else {
      fixture.detectChanges();
    }
  }

  afterEach(() => {
    vi.useRealTimers();
    TestBed.resetTestingModule();
  });

  it('shows the current question and updates the progress when answering', async () => {
    await render();
    expect(element().textContent).toContain('Primera pregunta');
    expect(element().querySelector('.test-runner__progress-text')?.textContent).toContain('0/2');

    const radios = element().querySelectorAll<HTMLInputElement>('.answer-option__input');
    radios[1].click();
    await fixture.whenStable();

    expect(radios[1].checked).toBe(true);
    expect(element().querySelector('.test-runner__progress-text')?.textContent).toContain('1/2');
  });

  it('answers with letter shortcuts and moves with the arrow keys', async () => {
    await render();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'b' }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    await fixture.whenStable();

    expect(element().textContent).toContain('Segunda pregunta');
    const chips = element().querySelectorAll('.question-chip:not(.question-chip--legend)');
    expect(chips[0].getAttribute('data-state')).toBe('answered');
    expect(chips[1].getAttribute('aria-current')).toBe('step');
  });

  it('warns about unanswered questions in the review and submits the answers', async () => {
    await render();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
    await fixture.whenStable();

    buttonWithText('REVIEW_AND_FINISH')?.click();
    await fixture.whenStable();

    expect(element().querySelector('.test-review__warning')).not.toBeNull();
    buttonWithText('SUBMIT_TEST')?.click();

    expect(submissions).toHaveLength(1);
    expect(submissions[0].answers).toEqual({ q1: 'a' });
    expect(submissions[0].timedOut).toBe(false);
  });

  it('locks the answer and shows feedback in practice mode', async () => {
    await render({ mode: 'practice' });

    element().querySelectorAll<HTMLInputElement>('.answer-option__input')[0].click();
    await fixture.whenStable();

    expect(element().querySelector('.question-view__feedback--wrong')).not.toBeNull();
    const radios = element().querySelectorAll<HTMLInputElement>('.answer-option__input');
    expect(Array.from(radios).every((radio) => radio.disabled)).toBe(true);
  });

  it('submits automatically when the time limit runs out', async () => {
    vi.useFakeTimers();
    await render({ timeLimitMinutes: 1, startedAt: Date.now() }, false);

    vi.advanceTimersByTime(61_000);

    expect(submissions).toHaveLength(1);
    expect(submissions[0].timedOut).toBe(true);
  });
});
