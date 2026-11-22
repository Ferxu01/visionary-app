import type { LangCode } from '@core/components/language/language.model';
import type { Role } from '@core/models/role.model';
import type {
  BillingCycle,
  PlanPricing,
  SubscriptionPlan,
  SubscriptionPlanId,
} from '@core/models/subscription.model';

/** Días de prueba gratuita del plan individual. */
export const TRIAL_DAYS = 14;

/** Dirección de contacto comercial para el plan educativo (provisional). */
export const VISIONARY_CONTACT_EMAIL = 'contacto@visionary.app';

export const BILLING_CYCLES: readonly BillingCycle[] = ['monthly', 'yearly'];

export const BILLING_LABEL_KEYS: Record<BillingCycle, string> = {
  monthly: 'BILLING_MONTHLY',
  yearly: 'BILLING_YEARLY',
};

export const SUBSCRIPTION_PLANS: readonly SubscriptionPlan[] = [
  {
    id: 'individual',
    nameKey: 'PLAN_INDIVIDUAL',
    descriptionKey: 'PLAN_INDIVIDUAL_DESCRIPTION',
    featuresIntroKey: 'PLAN_INDIVIDUAL_INCLUDES',
    featureKeys: [
      'PLAN_FEATURE_3D_MODEL',
      'PLAN_FEATURE_UNLIMITED_CHATBOT',
      'PLAN_FEATURE_SUPPORT_24H',
    ],
    pricing: { monthly: 25, yearly: 200 },
    popular: true,
  },
  {
    id: 'educational',
    nameKey: 'PLAN_EDUCATIONAL',
    descriptionKey: 'PLAN_EDUCATIONAL_DESCRIPTION',
    featuresIntroKey: 'PLAN_EDUCATIONAL_INCLUDES',
    featureKeys: [
      'PLAN_FEATURE_TEACHER_STUDENT_ACCOUNTS',
      'PLAN_FEATURE_STUDENT_GROUPS',
      'PLAN_FEATURE_TESTS',
    ],
    pricing: null,
    popular: false,
  },
];

export const ROLE_LABEL_KEYS: Record<Role, string> = {
  Admin: 'ROLE_ADMIN',
  Teacher: 'ROLE_TEACHER',
  Student: 'ROLE_STUDENT',
  IndividualUser: 'ROLE_INDIVIDUAL_USER',
};

export function getSubscriptionPlan(id: SubscriptionPlanId): SubscriptionPlan {
  const plan = SUBSCRIPTION_PLANS.find((candidate) => candidate.id === id);
  if (!plan) throw new Error(`Unknown subscription plan: ${id}`);
  return plan;
}

export function isBillingCycle(value: unknown): value is BillingCycle {
  return BILLING_CYCLES.some((cycle) => cycle === value);
}

/** Plan que corresponde a cada rol: profesores y alumnos van con el educativo. `Admin` no tiene plan. */
export function planForRole(role: Role): SubscriptionPlanId | null {
  switch (role) {
    case 'IndividualUser':
      return 'individual';
    case 'Teacher':
    case 'Student':
      return 'educational';
    case 'Admin':
      return null;
  }
}

export function priceFor(pricing: PlanPricing, cycle: BillingCycle): number {
  return pricing[cycle];
}

/** Lo que cuesta al mes el plan anual. */
export function yearlyMonthlyEquivalent(pricing: PlanPricing): number {
  return pricing.yearly / 12;
}

/** Lo que cuestan doce meses con facturación mensual. */
export function monthlyYearlyEquivalent(pricing: PlanPricing): number {
  return pricing.monthly * 12;
}

/** Porcentaje (redondeado) que se ahorra con la facturación anual. */
export function yearlySavingsPercent(pricing: PlanPricing): number {
  return Math.round((1 - pricing.yearly / monthlyYearlyEquivalent(pricing)) * 100);
}

/** Importe en euros según el idioma; sin decimales si el importe es entero. */
export function formatPrice(amountEur: number, lang: LangCode): string {
  const fractionDigits = Number.isInteger(amountEur) ? 0 : 2;
  return new Intl.NumberFormat(lang, {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: 2,
  }).format(amountEur);
}
