import { Test } from './test.model';
import { Teacher } from './user.model';

export enum QuestionType {
  TRUE_FALSE = 0,
  MULTIPLE_OPTION = 1,
  MODEL_SELECTION = 2,
}

interface BaseQuestion {
  stem: string;
  teacherId: Teacher['id'];
  testId: Test['id'];
}

interface PreguntaVerdaderoFalso extends BaseQuestion {
  type: QuestionType.TRUE_FALSE;
  rightAnswer: 'Verdadero' | 'Falso';
  wrongAnswer1: 'Verdadero' | 'Falso';
}

interface PreguntaOpcionMultiple extends BaseQuestion {
  type: QuestionType.MULTIPLE_OPTION;
  rightAnswer: string;
  wrongAnswer1: string;
  wrongAnswer2: string;
  wrongAnswer3: string;
}

interface PreguntaSeleccionModelo3D extends BaseQuestion {
  type: QuestionType.MODEL_SELECTION;
  rightAnswer: string;
}

type PossibleQuestion = PreguntaVerdaderoFalso | PreguntaOpcionMultiple | PreguntaSeleccionModelo3D;

export type Question = PossibleQuestion & { id: string };
