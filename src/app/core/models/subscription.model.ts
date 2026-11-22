export type SubscriptionPlanId = 'educational' | 'individual';

/** Periodicidad de facturación de una suscripción. */
export type BillingCycle = 'monthly' | 'yearly';

/** Precios de un plan en euros para cada periodicidad. */
export interface PlanPricing {
  readonly monthly: number;
  readonly yearly: number;
}

export interface SubscriptionPlan {
  readonly id: SubscriptionPlanId;
  readonly nameKey: string;
  readonly descriptionKey: string;
  /** Frase que introduce la lista de ventajas. */
  readonly featuresIntroKey: string;
  /** Ventajas del plan (claves de traducción). */
  readonly featureKeys: readonly string[];
  /** `null` = sin precio fijo: se contrata contactando con Visionary. */
  readonly pricing: PlanPricing | null;
  /** Se destaca como el plan más popular. */
  readonly popular: boolean;
}
