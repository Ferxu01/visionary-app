import {
  formatPrice,
  getSubscriptionPlan,
  isBillingCycle,
  monthlyYearlyEquivalent,
  planForRole,
  SUBSCRIPTION_PLANS,
  yearlyMonthlyEquivalent,
  yearlySavingsPercent,
} from './subscription-plans';

const normalizeSpaces = (text: string) => text.replace(/\s/g, ' ');

describe('planForRole', () => {
  it.each([
    ['IndividualUser', 'individual'],
    ['Teacher', 'educational'],
    ['Student', 'educational'],
    ['Admin', null],
  ] as const)('maps %s to %s', (role, plan) => {
    expect(planForRole(role)).toBe(plan);
  });

  it('only maps roles to existing plans', () => {
    const ids = SUBSCRIPTION_PLANS.map((plan) => plan.id);
    expect(ids).toEqual(['individual', 'educational']);
  });
});

describe('plan pricing', () => {
  const pricing = getSubscriptionPlan('individual').pricing!;

  it('prices the individual plan at 25 € a month or 200 € a year', () => {
    expect(pricing).toEqual({ monthly: 25, yearly: 200 });
  });

  it('gives the equivalence between both billing cycles', () => {
    expect(yearlyMonthlyEquivalent(pricing)).toBeCloseTo(16.67, 2);
    expect(monthlyYearlyEquivalent(pricing)).toBe(300);
    expect(yearlySavingsPercent(pricing)).toBe(33);
  });

  it('has no fixed price for the educational plan', () => {
    expect(getSubscriptionPlan('educational').pricing).toBeNull();
  });
});

describe('isBillingCycle', () => {
  it('accepts only known cycles', () => {
    expect(isBillingCycle('monthly')).toBe(true);
    expect(isBillingCycle('yearly')).toBe(true);
    expect(isBillingCycle('weekly')).toBe(false);
    expect(isBillingCycle(undefined)).toBe(false);
  });
});

describe('formatPrice', () => {
  it('formats euros for the active language, with decimals only when needed', () => {
    expect(normalizeSpaces(formatPrice(25, 'es'))).toBe('25 €');
    expect(formatPrice(25, 'en')).toBe('€25');
    expect(normalizeSpaces(formatPrice(200 / 12, 'es'))).toBe('16,67 €');
  });
});
