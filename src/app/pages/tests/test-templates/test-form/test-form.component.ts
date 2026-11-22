import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { LinkComponent } from '@core/components/link/link.component';
import { ModalComponent } from '@core/components/modal/modal.component';
import { type StepItem, StepperComponent } from '@core/components/stepper/stepper.component';
import { TableComponent } from '@core/components/table/table.component';
import type { HasUnsavedChanges } from '@core/guards/can-deactivate.guard';
import type { Group } from '@core/models/group.model';
import { type Question, QuestionType } from '@core/models/question.model';
import type { Test, TestAssignment } from '@core/models/test.model';
import { GroupsService } from '@core/services/groups.service';
import { QuestionsService } from '@core/services/questions.service';
import { TestsService } from '@core/services/tests.service';
import { UserService } from '@core/services/users.service';
import {
  eyePartLabelKey,
  isEyePart,
  MODEL_TYPE_LABEL_KEYS,
  MODEL_TYPES,
  type ModelType,
  SELECTABLE_EYE_PARTS,
} from '@core/three-engine/three-engine.model';
import { TranslocoPipe } from '@jsverse/transloco';
import {
  countQuestionsByType,
  diffAssignments,
  distinctAnswersValidator,
  groupIdsFingerprint,
  moveItem,
  notBeforeTodayValidator,
  questionsFingerprint,
  todayIsoDate,
  trueFalseLabelKey,
} from './test-form.util';

/** Al menos un carácter que no sea un espacio. */
const NOT_BLANK = Validators.pattern(/\S/);

const MULTIPLE_OPTION_ANSWERS = [
  'rightAnswer',
  'wrongAnswer1',
  'wrongAnswer2',
  'wrongAnswer3',
] as const;

@Component({
  selector: 'app-test-form',
  templateUrl: './test-form.component.html',
  imports: [
    ReactiveFormsModule,
    DatePipe,
    TranslocoPipe,
    LinkComponent,
    StepperComponent,
    ModalComponent,
    TableComponent,
    IconComponent,
  ],
})
export class TestFormComponent implements HasUnsavedChanges {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly testsService = inject(TestsService);
  private readonly groupsService = inject(GroupsService);
  private readonly userService = inject(UserService);
  private readonly questionsService = inject(QuestionsService);

  private readonly currentUser = this.userService.currentUser;

  readonly unsavedChangesModal = viewChild<ModalComponent>('unsavedChangesModal');
  private readonly deleteQuestionModal = viewChild<ModalComponent>('deleteQuestionModal');
  allowNavigation = false;
  blockedNavigationUrl?: string;

  protected readonly formSteps: StepItem[] = [
    { label: 'INFORMATION', description: 'BASIC_TEST_DATA_DESCRIPTION' },
    { label: 'QUESTIONS', description: 'QUESTION_DATA_MANAGEMENT' },
    { label: 'ASSIGNMENT', description: 'ASSIGN_GROUPS_DATA' },
  ];

  protected readonly questionType = QuestionType;
  protected readonly modelTypes = MODEL_TYPES;
  protected readonly modelTypeLabelKeys = MODEL_TYPE_LABEL_KEYS;
  protected readonly eyePartLabelKey = eyePartLabelKey;
  protected readonly trueFalseLabelKey = trueFalseLabelKey;

  protected readonly testId = this.route.snapshot.paramMap.get('id');
  protected readonly isEditingTest = this.testId !== null;

  // Datos guardados al entrar: base para detectar cambios y para no perder resultados al editar.
  private readonly savedTest = this.testId ? this.testsService.getTest(this.testId) : null;
  private readonly savedQuestions = this.testId
    ? this.questionsService.getQuestionsByTest(this.testId)
    : [];
  private readonly savedGroupIds = this.testId
    ? this.testsService.getAssignmentsByTest(this.testId).map((assignment) => assignment.groupId)
    : [];
  private readonly savedQuestionsFingerprint = questionsFingerprint(this.savedQuestions);
  private readonly savedGroupIdsFingerprint = groupIdsFingerprint(this.savedGroupIds);

  /* ─── Paso 1: información ─────────────────────────────── */

  protected readonly minDate = todayIsoDate();
  protected readonly sectionSuggestions = this.testsService.getPracticeSections();

  protected readonly testInfoForm = new FormGroup({
    title: new FormControl('', { validators: [Validators.required, NOT_BLANK], nonNullable: true }),
    section: new FormControl<string | null>(null),
    date: new FormControl('', {
      validators: notBeforeTodayValidator(() => this.savedTest?.date ?? ''),
      nonNullable: true,
    }),
    timeLimitMinutes: new FormControl<number | null>(null, [Validators.min(1)]),
    showCorrectAnswers: new FormControl(false, { nonNullable: true }),
  });

  /* ─── Paso 2: preguntas ───────────────────────────────── */

  protected readonly testQuestions = signal<Question[]>(this.savedQuestions);
  protected readonly showQuestionForm = signal(false);
  protected readonly isEditingQuestion = signal(false);
  private readonly questionPendingDeletion = signal<Question['id'] | null>(null);

  protected readonly questionForm = new FormGroup(
    {
      id: new FormControl<Question['id'] | null>(null),
      stem: new FormControl('', {
        validators: [Validators.required, NOT_BLANK],
        nonNullable: true,
      }),
      type: new FormControl<QuestionType>(QuestionType.TRUE_FALSE, { nonNullable: true }),
      rightAnswer: new FormControl('', { validators: Validators.required, nonNullable: true }),
      wrongAnswer1: new FormControl('', { nonNullable: true }),
      wrongAnswer2: new FormControl('', { nonNullable: true }),
      wrongAnswer3: new FormControl('', { nonNullable: true }),
      modelType: new FormControl<ModelType>('Sagital', { nonNullable: true }),
      showPartNames: new FormControl(false, { nonNullable: true }),
    },
    { validators: distinctAnswersValidator(MULTIPLE_OPTION_ANSWERS) },
  );

  protected readonly selectedModelType = signal<ModelType>('Sagital');
  protected readonly selectableParts = computed(
    () => SELECTABLE_EYE_PARTS[this.selectedModelType()],
  );

  protected readonly canLeaveQuestionsStep = computed(
    () => this.testQuestions().length > 0 && !this.showQuestionForm(),
  );

  /* ─── Paso 3: asignación y resumen ────────────────────── */

  protected readonly groupsData = computed(() => this.groupsService.getGroups());
  private readonly allGroupIds = computed(() =>
    (this.groupsData().items ?? []).map((group) => group.id),
  );
  protected readonly groupIds = signal<Group['id'][]>(this.savedGroupIds);
  protected readonly areAllGroupsSelected = computed(() => {
    const all = this.allGroupIds();
    return all.length > 0 && all.every((id) => this.groupIds().includes(id));
  });

  protected readonly questionCountsByType = computed(() =>
    countQuestionsByType(this.testQuestions()),
  );

  /** Resultados de alumnos que se perderán al desasignar grupos que ya tenían el test. */
  protected readonly resultsLostByUnassigning = computed(() => {
    if (!this.testId) return 0;
    const { assignmentsToRemove } = diffAssignments(
      this.testsService.getAssignmentsByTest(this.testId),
      this.groupIds(),
    );
    return assignmentsToRemove.reduce(
      (total, assignment) => total + this.testsService.getResultsByAssignment(assignment.id).length,
      0,
    );
  });

  constructor() {
    if (this.testId && !this.savedTest) {
      this.leavePage();
      return;
    }
    if (this.savedTest) {
      this.testInfoForm.patchValue(this.savedTest);
    }

    // Al cambiar de tipo de pregunta la respuesta anterior deja de tener sentido.
    this.questionForm.controls.type.valueChanges.pipe(takeUntilDestroyed()).subscribe((type) => {
      this.questionForm.controls.rightAnswer.setValue('');
      this.syncAnswerValidators(type);
    });

    // Las partes seleccionables dependen del corte elegido.
    this.questionForm.controls.modelType.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((modelType) => {
        this.selectedModelType.set(modelType);
        const rightAnswer = this.questionForm.controls.rightAnswer.value;
        if (!isEyePart(rightAnswer) || !SELECTABLE_EYE_PARTS[modelType].includes(rightAnswer)) {
          this.questionForm.controls.rightAnswer.setValue('');
        }
      });
  }

  hasUnsavedChanges(): boolean {
    return (
      this.testInfoForm.dirty ||
      (this.showQuestionForm() && this.questionForm.dirty) ||
      questionsFingerprint(this.testQuestions()) !== this.savedQuestionsFingerprint ||
      groupIdsFingerprint(this.groupIds()) !== this.savedGroupIdsFingerprint
    );
  }

  protected onConfirmLeave(): void {
    this.leavePage();
  }

  protected onCancelLeave(): void {
    this.allowNavigation = false;
    this.blockedNavigationUrl = undefined;
  }

  /**
   * Sale sin volver a preguntar por cambios sin guardar: al destino que se bloqueó
   * o, si no lo hay (p. ej. tras guardar), a la lista de plantillas.
   */
  private leavePage(): void {
    this.allowNavigation = true;
    const url = this.blockedNavigationUrl;
    this.blockedNavigationUrl = undefined;
    if (url) {
      this.router.navigateByUrl(url);
      return;
    }
    this.router.navigate(['/tests', 'templates']);
  }

  /* ─── Paso 2: preguntas ───────────────────────────────── */

  protected onAddQuestion(): void {
    this.resetQuestionForm();
    this.showQuestionForm.set(true);
  }

  protected onEditQuestion(id: Question['id']): void {
    const question = this.testQuestions().find((item) => item.id === id);
    if (!question) return;

    this.resetQuestionForm();
    // El tipo va primero: al cambiarlo se vacía la respuesta, que se rellena después.
    this.questionForm.controls.type.setValue(question.type);
    if (question.type === QuestionType.MODEL_SELECTION) {
      this.questionForm.controls.modelType.setValue(question.modelType);
    }
    // Sin emitir: volver a emitir `type` vaciaría la respuesta según el orden de las claves.
    this.questionForm.patchValue(question, { emitEvent: false });
    if (question.type !== QuestionType.MULTIPLE_OPTION) {
      // En V/F `wrongAnswer1` se deriva de la correcta: no se muestra ni se edita.
      this.questionForm.controls.wrongAnswer1.setValue('');
    }
    this.questionForm.markAsPristine();

    this.isEditingQuestion.set(true);
    this.showQuestionForm.set(true);
  }

  protected onCancelQuestion(): void {
    this.resetQuestionForm();
  }

  /** Las preguntas 3D necesitan una parte válida del corte elegido. */
  protected isQuestionAnswerValid(): boolean {
    const { type, rightAnswer, modelType } = this.questionForm.getRawValue();
    if (type !== QuestionType.MODEL_SELECTION) return true;
    return isEyePart(rightAnswer) && SELECTABLE_EYE_PARTS[modelType].includes(rightAnswer);
  }

  protected canSubmitQuestion(): boolean {
    return this.questionForm.valid && this.isQuestionAnswerValid();
  }

  protected onSubmitQuestion(): void {
    if (!this.canSubmitQuestion()) {
      this.questionForm.markAllAsTouched();
      return;
    }

    const editingId = this.isEditingQuestion() ? this.questionForm.controls.id.value : null;
    const question = this.buildQuestionFromForm(editingId ?? crypto.randomUUID());
    if (!question) return;

    if (editingId) {
      this.testQuestions.update((questions) =>
        questions.map((item) => (item.id === editingId ? question : item)),
      );
    } else {
      this.testQuestions.update((questions) => [...questions, question]);
    }
    this.resetQuestionForm();
  }

  protected onDuplicateQuestion(id: Question['id']): void {
    this.testQuestions.update((questions) => {
      const index = questions.findIndex((question) => question.id === id);
      if (index === -1) return questions;
      const copy: Question = { ...questions[index], id: crypto.randomUUID() };
      return [...questions.slice(0, index + 1), copy, ...questions.slice(index + 1)];
    });
  }

  protected onMoveQuestion(index: number, offset: -1 | 1): void {
    this.testQuestions.update((questions) => moveItem(questions, index, index + offset));
  }

  protected onRequestDeleteQuestion(id: Question['id']): void {
    this.questionPendingDeletion.set(id);
    this.deleteQuestionModal()?.open();
  }

  protected onConfirmDeleteQuestion(): void {
    const id = this.questionPendingDeletion();
    if (id) {
      this.testQuestions.update((questions) => questions.filter((question) => question.id !== id));
    }
    this.questionPendingDeletion.set(null);
  }

  protected onCancelDeleteQuestion(): void {
    this.questionPendingDeletion.set(null);
  }

  private resetQuestionForm(): void {
    this.showQuestionForm.set(false);
    this.isEditingQuestion.set(false);
    this.questionForm.reset();
    this.selectedModelType.set(this.questionForm.controls.modelType.value);
  }

  /** Las alternativas incorrectas solo son obligatorias en opción múltiple. */
  private syncAnswerValidators(type: QuestionType): void {
    const { wrongAnswer1, wrongAnswer2, wrongAnswer3 } = this.questionForm.controls;
    [wrongAnswer1, wrongAnswer2, wrongAnswer3].forEach((control) => {
      control.setValidators(
        type === QuestionType.MULTIPLE_OPTION ? [Validators.required, NOT_BLANK] : null,
      );
      control.updateValueAndValidity({ emitEvent: false });
    });
  }

  /**
   * Construye la pregunta tipada a partir del formulario. `testId` y `teacherId`
   * se asignan definitivamente al guardar el test (`saveQuestions`).
   */
  private buildQuestionFromForm(id: Question['id']): Question | null {
    const value = this.questionForm.getRawValue();
    const base = {
      id,
      stem: value.stem.trim(),
      testId: this.testId ?? '',
      teacherId: this.currentUser().id,
    };

    switch (value.type) {
      case QuestionType.TRUE_FALSE: {
        const rightAnswer = value.rightAnswer === 'Falso' ? 'Falso' : 'Verdadero';
        return {
          ...base,
          type: QuestionType.TRUE_FALSE,
          rightAnswer,
          wrongAnswer1: rightAnswer === 'Verdadero' ? 'Falso' : 'Verdadero',
        };
      }
      case QuestionType.MULTIPLE_OPTION:
        return {
          ...base,
          type: QuestionType.MULTIPLE_OPTION,
          rightAnswer: value.rightAnswer.trim(),
          wrongAnswer1: value.wrongAnswer1.trim(),
          wrongAnswer2: value.wrongAnswer2.trim(),
          wrongAnswer3: value.wrongAnswer3.trim(),
        };
      case QuestionType.MODEL_SELECTION:
        if (!isEyePart(value.rightAnswer)) return null;
        return {
          ...base,
          type: QuestionType.MODEL_SELECTION,
          rightAnswer: value.rightAnswer,
          modelType: value.modelType,
          showPartNames: value.showPartNames,
        };
      default:
        return null;
    }
  }

  /* ─── Paso 3: asignación y guardado ───────────────────── */

  protected isGroupAssigned(id: Group['id']): boolean {
    return this.groupIds().includes(id);
  }

  protected onToggleGroup(id: Group['id']): void {
    this.groupIds.update((ids) =>
      ids.includes(id) ? ids.filter((groupId) => groupId !== id) : [...ids, id],
    );
  }

  protected onToggleAllGroups(): void {
    this.groupIds.set(this.areAllGroupsSelected() ? [] : this.allGroupIds());
  }

  protected canFinalize(): boolean {
    return this.testInfoForm.valid && this.canLeaveQuestionsStep();
  }

  protected onFinalize(): void {
    if (!this.canFinalize()) return;

    const testId = this.testId ?? crypto.randomUUID();
    const testData: Test = {
      ...this.testInfoForm.getRawValue(),
      title: this.testInfoForm.controls.title.value.trim(),
      numQuestions: this.testQuestions().length,
      id: testId,
      teacherId: this.savedTest?.teacherId ?? this.currentUser().id,
    };

    if (this.isEditingTest) {
      this.testsService.editTest(testId, testData);
      this.questionsService.deleteQuestionsByTest(testId);
    } else {
      this.testsService.addTest(testData);
    }

    this.saveQuestions(testId);
    this.saveAssignments(testId);
    this.leavePage();
  }

  private saveQuestions(testId: Test['id']): void {
    const teacherId = this.currentUser().id;
    this.testQuestions().forEach((question) =>
      this.questionsService.addQuestion({ ...question, testId, teacherId }),
    );
  }

  /** Solo añade y quita las asignaciones que cambian, para conservar los resultados del resto. */
  private saveAssignments(testId: Test['id']): void {
    const { groupIdsToAssign, assignmentsToRemove } = diffAssignments(
      this.testsService.getAssignmentsByTest(testId),
      this.groupIds(),
    );

    assignmentsToRemove.forEach((assignment) => this.testsService.deleteAssignment(assignment.id));
    groupIdsToAssign.forEach((groupId) => {
      const assignment: TestAssignment = {
        id: crypto.randomUUID(),
        testId,
        groupId,
        assignedAt: new Date().toISOString(),
      };
      this.testsService.addAssignment(assignment);
    });
  }
}
