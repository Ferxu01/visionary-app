export interface PricingFaq {
  readonly id: string;
  readonly questionKey: string;
  readonly answerKey: string;
}

export const PRICING_FAQS: readonly PricingFaq[] = [
  { id: 'trial', questionKey: 'FAQ_TRIAL_QUESTION', answerKey: 'FAQ_TRIAL_ANSWER' },
  {
    id: 'organizations',
    questionKey: 'FAQ_ORGANIZATIONS_QUESTION',
    answerKey: 'FAQ_ORGANIZATIONS_ANSWER',
  },
  { id: 'chatbot', questionKey: 'FAQ_CHATBOT_QUESTION', answerKey: 'FAQ_CHATBOT_ANSWER' },
  {
    id: 'satisfaction',
    questionKey: 'FAQ_SATISFACTION_QUESTION',
    answerKey: 'FAQ_SATISFACTION_ANSWER',
  },
];
