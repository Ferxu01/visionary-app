import type { EyePart, ModelType } from '@core/three-engine/three-engine.model';
import type { Test } from './test.model';
import type { Teacher } from './user.model';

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
  /** Parte del ojo que hay que seleccionar en el modelo 3D. */
  rightAnswer: EyePart;
  /** Corte del modelo 3D en el que se responde la pregunta. */
  modelType: ModelType;
  /**
   * Muestra al alumno el nombre de las estructuras mientras responde. Desactivado
   * cuando la pregunta consiste en identificar la estructura por su nombre.
   */
  showPartNames: boolean;
}

type PossibleQuestion = PreguntaVerdaderoFalso | PreguntaOpcionMultiple | PreguntaSeleccionModelo3D;

export type Question = PossibleQuestion & { id: string };
