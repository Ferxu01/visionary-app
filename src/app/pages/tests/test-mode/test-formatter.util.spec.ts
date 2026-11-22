import { type Question, QuestionType } from '@core/models/question.model';
import { formatearPreguntas } from './test-formatter.util';

const BASE = { teacherId: 'u1', testId: 't1' };

describe('formatearPreguntas', () => {
  it('maps true/false questions to translatable options', () => {
    const [question] = formatearPreguntas([
      {
        ...BASE,
        id: 'q1',
        stem: '¿Es cierto?',
        type: QuestionType.TRUE_FALSE,
        rightAnswer: 'Falso',
        wrongAnswer1: 'Verdadero',
      },
    ]);

    expect(question.kind).toBe('choice');
    if (question.kind !== 'choice') return;
    expect(question.options.map((option) => option.labelKey)).toEqual(['TRUE', 'FALSE']);
    expect(question.correctKey).toBe('b');
  });

  it('shuffles multiple choice options keeping track of the right one', () => {
    const question: Question = {
      ...BASE,
      id: 'q2',
      stem: '¿Cuál?',
      type: QuestionType.MULTIPLE_OPTION,
      rightAnswer: 'Iris',
      wrongAnswer1: 'Córnea',
      wrongAnswer2: 'Esclera',
      wrongAnswer3: '',
    };
    // random() fijo: barajado determinista
    const [processed] = formatearPreguntas([question], () => 0);

    expect(processed.kind).toBe('choice');
    if (processed.kind !== 'choice') return;
    expect(processed.options).toHaveLength(3); // La alternativa vacía se descarta
    const right = processed.options.find((option) => option.key === processed.correctKey);
    expect(right?.text).toBe('Iris');
    expect(processed.options.map((option) => option.key)).toEqual(['a', 'b', 'c']);
  });

  it('keeps the model type and right part of 3D selection questions', () => {
    const [processed] = formatearPreguntas([
      {
        ...BASE,
        id: 'q3',
        stem: 'Selecciona la retina',
        type: QuestionType.MODEL_SELECTION,
        rightAnswer: 'retina',
        modelType: 'Sagital',
        showPartNames: true,
      },
    ]);

    expect(processed).toEqual({
      id: 'q3',
      stem: 'Selecciona la retina',
      kind: 'model',
      modelType: 'Sagital',
      showPartNames: true,
      correctKey: 'retina',
    });
  });
});
