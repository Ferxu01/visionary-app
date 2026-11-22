import { Component, computed, effect, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { LinkComponent } from '@core/components/link/link.component';
import { ModalComponent } from '@core/components/modal/modal.component';
import { StepItem, StepperComponent } from '@core/components/stepper/stepper.component';
import { TableComponent } from '@core/components/table/table.component';
import { HasUnsavedChanges } from '@core/guards/can-deactivate.guard';
import { Group } from '@core/models/group.model';
import { Question, QuestionType } from '@core/models/question.model';
import { Test, TestAssignment } from '@core/models/test.model';
import { GroupsService } from '@core/services/groups.service';
import { QuestionsService } from '@core/services/questions.service';
import { TestsService } from '@core/services/tests.service';
import { UserService } from '@core/services/users.service';
import {
  eyePartLabelKey,
  isEyePart,
  isModelType,
  MODEL_TYPE_LABEL_KEYS,
  MODEL_TYPES,
  type ModelType,
  SELECTABLE_EYE_PARTS,
} from '@core/three-engine/three-engine.model';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-test-form',
  templateUrl: './test-form.component.html',
  imports: [
    ReactiveFormsModule,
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

  private readonly initialQuestionsCount = signal(0);

  readonly hasUnsavedChanges = computed(() => {
    const isFormDirty = this.testInfoForm.dirty;
    const questionsModified = this.testQuestions().length !== this.initialQuestionsCount();

    return isFormDirty || questionsModified;
  });
  readonly unsavedChangesModal = viewChild<ModalComponent>('unsavedChangesModal');
  allowNavigation = false;

  protected readonly formSteps: StepItem[] = [
    { label: 'INFORMATION', description: 'BASIC_TEST_DATA_DESCRIPTION' },
    { label: 'QUESTIONS', description: 'QUESTION_DATA_MANAGEMENT' },
    { label: 'ASSIGNMENT', description: 'ASSIGN_GROUPS_DATA' },
  ];

  protected readonly questionType = QuestionType;

  protected readonly isLoading = signal(false);
  protected readonly testId = computed(() => this.route.snapshot.paramMap.get('id'));
  protected readonly isEditingTest = computed(() => !!this.testId());

  /**
   *
   *  STEP 1
   *
   */
  protected readonly testInfoForm = new FormGroup({
    title: new FormControl('', {
      validators: Validators.required,
      nonNullable: true,
    }),
    numQuestions: new FormControl(0, {
      validators: [Validators.required, Validators.min(0)],
      nonNullable: true,
    }),
    section: new FormControl<string | null>(null),
    date: new FormControl('', {
      validators: Validators.required,
      nonNullable: true,
    }),
    timeLimitMinutes: new FormControl<number | null>(null, [Validators.min(1)]),
    showCorrectAnswers: new FormControl(false, { nonNullable: true }),
  });

  /**
   *
   *  STEP 2
   *
   */
  protected readonly showQuestionForm = signal(false);

  protected readonly testQuestions = signal<Question[]>([]);
  protected readonly isEditingQuestion = signal(false);

  // TODO: DE MOMENTO NO USADO, DESPUÉS PUEDE HACER FALTA
  // protected readonly testData = computed(() => {
  //   const testId = this.testId();
  //   if (!testId) return null;
  //   return this.testsService.getTest(testId);
  // });

  protected readonly questionForm = new FormGroup({
    id: new FormControl<Question['id'] | null>(null), // TODO: NECESARIO ESTO AQUÍ??
    stem: new FormControl('', [Validators.required]),
    type: new FormControl(0, [Validators.required]),
    rightAnswer: new FormControl('', [Validators.required]),
    wrongAnswer1: new FormControl(''),
    wrongAnswer2: new FormControl(''),
    wrongAnswer3: new FormControl(''),
    modelType: new FormControl<ModelType>('Sagital', { nonNullable: true }),
    showPartNames: new FormControl(false, { nonNullable: true }),
  });

  protected readonly modelTypes = MODEL_TYPES;
  protected readonly modelTypeLabelKeys = MODEL_TYPE_LABEL_KEYS;
  protected readonly eyePartLabelKey = eyePartLabelKey;
  protected readonly selectedModelType = signal<ModelType>('Sagital');
  protected readonly selectableParts = computed(
    () => SELECTABLE_EYE_PARTS[this.selectedModelType()],
  );

  /**
   *
   *  STEP 3
   *
   */
  protected readonly groupsData = computed(() => this.groupsService.getGroups());
  protected readonly groupIds = signal<Group['id'][]>([]);

  constructor() {
    // Al cambiar de tipo de pregunta la respuesta anterior deja de tener sentido.
    this.questionForm.controls.type.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.questionForm.controls.rightAnswer.setValue(''));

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

    effect(() => {
      const testId = this.testId();
      if (!testId) {
        this.initialQuestionsCount.set(0);
        return;
      }

      // 1. Cargar info básica del test
      const testData = this.testsService.getTest(testId);
      if (testData) {
        this.testInfoForm.patchValue(testData);
      }

      // 2. Cargar las preguntas asociadas a este test
      const questions = this.questionsService.getQuestionsByTest(testId);
      if (questions) {
        this.testQuestions.set(questions);
        this.initialQuestionsCount.set(questions.length);
      }

      // 3. Cargar los grupos que ya están asignados a este test
      const assignments = this.testsService.getAssignmentsByTest(testId);
      if (assignments) {
        const assignedGroupIds = assignments.map((assignment) => assignment.groupId);
        this.groupIds.set(assignedGroupIds);
      }
    });
  }

  protected onConfirmLeave(): void {
    this.allowNavigation = true; // Autorizamos la salida
    this.navigateToTestTemplatesPage();
  }

  private navigateToTestTemplatesPage(): void {
    this.router.navigate(['/tests', 'templates']);
  }

  protected onCancelLeave(): void {
    this.allowNavigation = false;
  }

  /**
   *
   *  STEP 2
   *
   */
  protected openEditQuestionForm(id: Question['id']): void {
    this.isEditingQuestion.set(true);
    this.showQuestionForm.set(true);

    const questionData = this.testQuestions().find((question) => question.id === id);
    if (!questionData) return;
    // El tipo va primero: al cambiarlo se vacía la respuesta, que se rellena después.
    this.questionForm.controls.type.setValue(questionData.type);
    if (questionData.type === QuestionType.MODEL_SELECTION) {
      this.questionForm.controls.modelType.setValue(questionData.modelType);
    }
    this.questionForm.patchValue(questionData);
  }

  /** Las preguntas 3D necesitan una parte válida del corte elegido. */
  protected isQuestionAnswerValid(): boolean {
    const { type, rightAnswer, modelType } = this.questionForm.getRawValue();
    if (type !== QuestionType.MODEL_SELECTION) return true;
    return isEyePart(rightAnswer) && SELECTABLE_EYE_PARTS[modelType].includes(rightAnswer);
  }

  protected handleQuestionSubmit(): void {
    if (this.questionForm.invalid || !this.isQuestionAnswerValid()) return;

    if (this.isEditingQuestion()) {
      const id = this.questionForm.get('id')?.value;
      if (!id) return;
      return this.updateQuestion(id);
    }
    this.addQuestion();
  }

  private addQuestion(): void {
    const question = this.buildQuestionFromForm(crypto.randomUUID());
    if (!question) return;
    this.testQuestions.update((prev) => [...prev, question]);
    this.closeQuestionForm();
  }

  private updateQuestion(id: Question['id']): void {
    const question = this.buildQuestionFromForm(id);
    if (!question) return;
    this.testQuestions.update((questions) => questions.map((q) => (q.id === id ? question : q)));
    this.closeQuestionForm();
  }

  /**
   * Construye la pregunta tipada a partir del formulario. `testId` y `teacherId`
   * se asignan definitivamente al guardar el test (`addTestQuestions`).
   */
  private buildQuestionFromForm(id: Question['id']): Question | null {
    const value = this.questionForm.getRawValue();
    const base = {
      id,
      stem: value.stem ?? '',
      testId: this.testId() ?? '',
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
          rightAnswer: value.rightAnswer ?? '',
          wrongAnswer1: value.wrongAnswer1 ?? '',
          wrongAnswer2: value.wrongAnswer2 ?? '',
          wrongAnswer3: value.wrongAnswer3 ?? '',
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

  protected removeQuestion(id: Question['id']): void {
    this.testQuestions.update((prev) => prev.filter((question) => question.id !== id));
  }

  private closeQuestionForm(): void {
    this.showQuestionForm.set(false);
    this.questionForm.reset();
    this.selectedModelType.set(this.questionForm.controls.modelType.value);

    this.isEditingQuestion.set(false);
  }

  /**
   *
   *  STEP 3
   *
   */
  protected finalizeTestTemplate(): void {
    if (this.isEditingTest()) return this.updateTestTemplate();

    this.createTestTemplate();
  }

  protected toggleAssignGroup(id: Group['id']): void {
    if (!this.isGroupAssigned(id)) return this.assignGroup(id);
    this.unassignGroup(id);
  }

  protected isGroupAssigned(id: Group['id']): boolean {
    return this.groupIds().some((groupId) => groupId === id);
  }

  private createTestTemplate(): void {
    const newTestId = this.createTest();
    this.addTestQuestions(newTestId);
    this.assignGroupsToTest(newTestId);

    this.navigateToTestTemplatesPage();
  }

  private updateTestTemplate(): void {
    const testId = this.testId();
    if (!testId) return;

    const testInfo = this.testInfoForm.getRawValue();
    this.testsService.editTest(testId, testInfo);

    // Limpiamos y volvemos a registrar las preguntas actualizadas
    this.questionsService.deleteQuestionsByTest(testId);
    this.addTestQuestions(testId);

    // Limpiamos y volvemos a registrar los grupos asignados
    this.testsService.deleteAssignmentsByTest(testId);
    this.assignGroupsToTest(testId);

    this.navigateToTestTemplatesPage();
  }

  private createTest(): Test['id'] {
    const testInfo = this.testInfoForm.getRawValue();

    const testId = crypto.randomUUID();
    const testInfoData = {
      ...testInfo,
      id: testId,
      teacherId: this.currentUser().id,
    };
    this.testsService.addTest(testInfoData);
    return testId;
  }

  private addTestQuestions(testId: Test['id']): void {
    const questions = this.testQuestions();
    questions.forEach((question) => {
      const baseProperties = {
        id: question.id,
        testId,
        stem: question.stem,
        teacherId: this.currentUser().id,
      };

      let questionData: Question;

      switch (question.type) {
        case QuestionType.TRUE_FALSE:
          questionData = {
            ...baseProperties,
            type: QuestionType.TRUE_FALSE,
            rightAnswer: question.rightAnswer,
            wrongAnswer1: question.wrongAnswer1 || 'Falso',
          };
          break;

        case QuestionType.MULTIPLE_OPTION:
          questionData = {
            ...baseProperties,
            type: QuestionType.MULTIPLE_OPTION,
            rightAnswer: question.rightAnswer,
            wrongAnswer1: question.wrongAnswer1,
            wrongAnswer2: question.wrongAnswer2,
            wrongAnswer3: question.wrongAnswer3,
          };
          break;

        case QuestionType.MODEL_SELECTION:
          if (!isEyePart(question.rightAnswer) || !isModelType(question.modelType)) return;
          questionData = {
            ...baseProperties,
            type: QuestionType.MODEL_SELECTION,
            rightAnswer: question.rightAnswer,
            modelType: question.modelType,
            showPartNames: question.showPartNames === true,
          };
          break;

        default:
          return;
      }

      this.questionsService.addQuestion(questionData);
    });
  }

  private assignGroupsToTest(testId: Test['id']): void {
    this.groupIds().forEach((groupId) => {
      const assignment: TestAssignment = {
        id: crypto.randomUUID(),
        testId: testId,
        groupId: groupId,
        assignedAt: new Date().toISOString(),
      };

      this.testsService.addAssignment(assignment);
    });
  }

  private assignGroup(id: Group['id']): void {
    this.groupIds.update((prev) => [...prev, id]);
  }

  private unassignGroup(id: Group['id']): void {
    this.groupIds.update((prev) => prev.filter((groupId) => groupId !== id));
  }
}
