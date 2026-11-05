export type TestWorkflowState = 'WAITING' | 'IN_PROGRESS' | 'COMPLETED';

export interface UserAnswer {
  questionText: string;
  selectedOptionKey: string;
  selectedOptionText: string;
}
