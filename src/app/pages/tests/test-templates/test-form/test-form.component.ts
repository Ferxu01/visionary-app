import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormField, FormRoot, form, min, required, validate } from '@angular/forms/signals';
import { ActivatedRoute, Router } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { LinkComponent } from '@core/components/link/link.component';
import { ModalComponent } from '@core/components/modal/modal.component';
import { type StepItem, StepperComponent } from '@core/components/stepper/stepper.component';
import { TableComponent } from '@core/components/table/table.component';
import type { ConfirmsLeave } from '@core/guards/can-deactivate.guard';
import type { Group } from '@core/models/group.model';
import { type Question, QuestionType } from '@core/models/question.model';
import type { Test, TestAssignment } from '@core/models/test.model';
import { GroupsService } from '@core/services/groups.service';
import { QuestionsService } from '@core/services/questions.service';
import { TestsService } from '@core/services/tests.service';
import { UserService } from '@core/services/users.service';
import { pagedList } from '@core/utils/paged-list';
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
  groupIdsFingerprint,
  hasDuplicatedAnswers,
  hasErrorKind,
  isBlank,
  isPastDate,
  moveItem,
  questionsFingerprint,
  todayIsoDate,
  trueFalseLabelKey,
} from './test-form.util';

/** Modelo del paso 1 (Signal Forms). `section` vacía se guarda como `null`. */
interface TestInfoModel {
  title: string;
  section: string;
  date: string;
  timeLimitMinutes: number | null;
  showCorrectAnswers: boolean;
}

/**
 * Modelo plano del formulario de pregunta: reúne los campos de todos los tipos.
 * `buildQuestionFromForm` lo convierte en la `Question` tipada según `type`.
 */
interface QuestionFormModel {
  stem: string;
  type: QuestionType;
  rightAnswer: string;
  wrongAnswer1: string;
  wrongAnswer2: string;
  wrongAnswer3: string;
  modelType: ModelType;
  showPartNames: boolean;
}

const EMPTY_QUESTION: QuestionFormModel = {
  stem: '',
  type: QuestionType.TRUE_FALSE,
  rightAnswer: '',
  wrongAnswer1: '',
  wrongAnswer2: '',
  wrongAnswer3: '',
  modelType: 'Sagital',
  showPartNames: false,
};

function toTestInfoModel(test: Test | null): TestInfoModel {
  return {
    title: test?.title ?? '',
    section: test?.section ?? '',
    date: test?.date ?? '',
    timeLimitMinutes: test?.timeLimitMinutes ?? null,
    showCorrectAnswers: test?.showCorrectAnswers ?? false,
  };
}

function toQuestionModel(question: Question): QuestionFormModel {
  const base = { ...EMPTY_QUESTION, stem: question.stem, type: question.type };
  switch (question.type) {
    case QuestionType.TRUE_FALSE:
      // `wrongAnswer1` se deriva de la correcta: no se muestra ni se edita.
      return { ...base, rightAnswer: question.rightAnswer };
    case QuestionType.MULTIPLE_OPTION:
      return {
        ...base,
        rightAnswer: question.rightAnswer,
        wrongAnswer1: question.wrongAnswer1,
        wrongAnswer2: question.wrongAnswer2,
        wrongAnswer3: question.wrongAnswer3,
      };
    case QuestionType.MODEL_SELECTION:
      return {
        ...base,
        rightAnswer: question.rightAnswer,
        modelType: question.modelType,
        showPartNames: question.showPartNames,
      };
  }
}

@Component({
  selector: 'app-test-form',
  templateUrl: './test-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormField,
    FormRoot,
    DatePipe,
    TranslocoPipe,
    LinkComponent,
    StepperComponent,
    ModalComponent,
    TableComponent,
    IconComponent,
  ],
})
export class TestFormComponent implements ConfirmsLeave {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly testsService = inject(TestsService);
  private readonly groupsService = inject(GroupsService);
  private readonly userService = inject(UserService);
  private readonly questionsService = inject(QuestionsService);

  private readonly currentUser = this.userService.currentUser;

  private readonly unsavedChangesModal = viewChild.required<ModalComponent>('unsavedChangesModal');
  private readonly deleteQuestionModal = viewChild<ModalComponent>('deleteQuestionModal');
  private readonly stepper = viewChild.required(StepperComponent);
  /** Tras guardar, los datos ya no coinciden con las huellas iniciales pero no hay nada pendiente. */
  private saved = false;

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
  protected readonly hasErrorKind = hasErrorKind;
  protected readonly questionTypeOptions = [
    { type: QuestionType.TRUE_FALSE, labelKey: 'TRUE_FALSE' },
    { type: QuestionType.MULTIPLE_OPTION, labelKey: 'MULTIPLE_OPTION' },
    { type: QuestionType.MODEL_SELECTION, labelKey: 'PART_SELECTION' },
  ] as const;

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

  protected readonly testInfoModel = signal<TestInfoModel>(toTestInfoModel(this.savedTest));

  protected readonly testInfoForm = form(
    this.testInfoModel,
    (path) => {
      required(path.title);
      validate(path.title, ({ value }) => (isBlank(value()) ? { kind: 'blank' } : null));
      validate(path.date, ({ value }) =>
        isPastDate(value(), this.savedTest?.date ?? '', todayIsoDate())
          ? { kind: 'pastDate' }
          : null,
      );
      min(path.timeLimitMinutes, 1);
    },
    {
      submission: {
        action: async () => {
          this.stepper().next();
          return undefined;
        },
      },
    },
  );

  /* ─── Paso 2: preguntas ───────────────────────────────── */

  protected readonly testQuestions = signal<Question[]>(this.savedQuestions);
  protected readonly showQuestionForm = signal(false);
  /** Id de la pregunta que se está editando; `null` al crear una nueva. */
  private readonly editingQuestionId = signal<Question['id'] | null>(null);
  protected readonly isEditingQuestion = computed(() => this.editingQuestionId() !== null);
  private readonly questionPendingDeletion = signal<Question['id'] | null>(null);

  protected readonly questionModel = signal<QuestionFormModel>(EMPTY_QUESTION);

  protected readonly questionForm = form(
    this.questionModel,
    (path) => {
      required(path.stem);
      validate(path.stem, ({ value }) => (isBlank(value()) ? { kind: 'blank' } : null));
      required(path.rightAnswer);

      // Las alternativas incorrectas solo se piden en opción múltiple.
      for (const answer of [path.wrongAnswer1, path.wrongAnswer2, path.wrongAnswer3]) {
        required(answer, {
          when: ({ valueOf }) => valueOf(path.type) === QuestionType.MULTIPLE_OPTION,
        });
      }
      for (const answer of [
        path.rightAnswer,
        path.wrongAnswer1,
        path.wrongAnswer2,
        path.wrongAnswer3,
      ]) {
        validate(answer, ({ value, valueOf }) =>
          valueOf(path.type) === QuestionType.MULTIPLE_OPTION && value() && isBlank(value())
            ? { kind: 'blank' }
            : null,
        );
      }

      // En las preguntas 3D la respuesta debe ser una parte seleccionable del corte elegido.
      validate(path.rightAnswer, ({ value, valueOf }) => {
        if (valueOf(path.type) !== QuestionType.MODEL_SELECTION) return null;
        const part = value();
        return isEyePart(part) && SELECTABLE_EYE_PARTS[valueOf(path.modelType)].includes(part)
          ? null
          : { kind: 'invalidPart' };
      });

      validate(path, ({ value }) => {
        const question = value();
        if (question.type !== QuestionType.MULTIPLE_OPTION) return null;
        const answers = [
          question.rightAnswer,
          question.wrongAnswer1,
          question.wrongAnswer2,
          question.wrongAnswer3,
        ];
        return hasDuplicatedAnswers(answers) ? { kind: 'duplicatedAnswers' } : null;
      });
    },
    {
      submission: {
        action: async () => {
          this.saveQuestionFromForm();
          return undefined;
        },
      },
    },
  );

  protected readonly selectableParts = computed(
    () => SELECTABLE_EYE_PARTS[this.questionModel().modelType],
  );

  protected readonly canLeaveQuestionsStep = computed(
    () => this.testQuestions().length > 0 && !this.showQuestionForm(),
  );

  /* ─── Paso 3: asignación y resumen ────────────────────── */

  /** Tabla paginada de grupos; la selección es independiente de la página visible. */
  protected readonly groups = pagedList({
    load: (request) => this.groupsService.listGroups(request),
  });
  protected readonly allGroupIds = computed(() =>
    this.groupsService.getVisibleGroups().map((group) => group.id),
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

  /** Intentos cuya nota no se recalculará si se cambian las preguntas. */
  protected readonly resultsOutdatedByQuestionChanges = computed(() => {
    if (!this.testId) return 0;
    if (questionsFingerprint(this.testQuestions()) === this.savedQuestionsFingerprint) return 0;
    return this.testsService.getTestDeletionImpact(this.testId).results;
  });

  constructor() {
    if (this.testId && !this.savedTest) {
      this.returnToTemplates();
    }
  }

  canLeave(): boolean | Promise<boolean> {
    return this.saved || !this.hasUnsavedChanges() || this.unsavedChangesModal().ask();
  }

  private hasUnsavedChanges(): boolean {
    return (
      this.testInfoForm().dirty() ||
      (this.showQuestionForm() && this.questionForm().dirty()) ||
      questionsFingerprint(this.testQuestions()) !== this.savedQuestionsFingerprint ||
      groupIdsFingerprint(this.groupIds()) !== this.savedGroupIdsFingerprint
    );
  }

  private returnToTemplates(): void {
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

    this.resetQuestionForm(toQuestionModel(question));
    this.editingQuestionId.set(question.id);
    this.showQuestionForm.set(true);
  }

  protected onCancelQuestion(): void {
    this.resetQuestionForm();
  }

  /** Al cambiar de tipo de pregunta la respuesta anterior deja de tener sentido. */
  protected onQuestionTypeChange(type: QuestionType): void {
    this.questionModel.update((question) => ({ ...question, type, rightAnswer: '' }));
    this.questionForm.type().markAsDirty();
  }

  /** Las partes seleccionables dependen del corte: se descarta la respuesta si ya no está en él. */
  protected onModelTypeChange(): void {
    const { rightAnswer, modelType } = this.questionModel();
    if (!isEyePart(rightAnswer) || !SELECTABLE_EYE_PARTS[modelType].includes(rightAnswer)) {
      this.questionForm.rightAnswer().value.set('');
    }
  }

  /** Acción de envío del formulario de pregunta: `submit` solo la ejecuta si es válido. */
  private saveQuestionFromForm(): void {
    const editingId = this.editingQuestionId();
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

  /** Cierra el formulario de pregunta y lo deja limpio (sin tocar ni modificar). */
  private resetQuestionForm(model: QuestionFormModel = EMPTY_QUESTION): void {
    this.showQuestionForm.set(false);
    this.editingQuestionId.set(null);
    this.questionForm().reset(model);
  }

  /**
   * Construye la pregunta tipada a partir del formulario. `testId` y `teacherId`
   * se asignan definitivamente al guardar el test (`saveQuestions`).
   */
  private buildQuestionFromForm(id: Question['id']): Question | null {
    const value = this.questionModel();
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
    const visible = this.allGroupIds();
    const hidden = this.groupIds().filter((id) => !visible.includes(id));
    this.groupIds.set(this.areAllGroupsSelected() ? hidden : [...hidden, ...visible]);
  }

  protected canFinalize(): boolean {
    return this.testInfoForm().valid() && this.canLeaveQuestionsStep();
  }

  protected onFinalize(): void {
    if (!this.canFinalize()) return;

    const testId = this.testId ?? crypto.randomUUID();
    const { title, section, date, timeLimitMinutes, showCorrectAnswers } = this.testInfoModel();
    const testData: Test = {
      title: title.trim(),
      section: section.trim() || null,
      date,
      timeLimitMinutes,
      showCorrectAnswers,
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
    this.saved = true;
    this.returnToTemplates();
  }

  private saveQuestions(testId: Test['id']): void {
    const teacherId = this.savedTest?.teacherId ?? this.currentUser().id;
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
