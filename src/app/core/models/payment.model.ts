import type { BillingCycle, SubscriptionPlanId } from './subscription.model';

/** Métodos de pago. `card` se procesa con Stripe y `paypal` con el sandbox de PayPal. */
export type PaymentMethod = 'card' | 'paypal' | 'apple-pay' | 'google-pay';

/** Lo que devuelve cada pasarela antes de completar el pago. */
export type PaymentAuthorization =
  | {
      readonly method: 'card';
      /** PaymentMethod de prueba creado con Stripe.js (`pm_…`). */
      readonly paymentMethodId: string;
      readonly cardLast4: string;
      readonly cardBrand: string;
    }
  | {
      readonly method: 'paypal';
      /** Pedido ya capturado en el sandbox de PayPal. */
      readonly orderId: string;
      readonly payerEmail: string | null;
    }
  | { readonly method: 'apple-pay' | 'google-pay' };

export interface PaymentRequest {
  readonly planId: SubscriptionPlanId;
  readonly billing: BillingCycle;
  readonly amountEur: number;
  readonly authorization: PaymentAuthorization;
}

export interface PaymentReceipt {
  /** Número de recibo, p. ej. `VIS-20261122-4F7K2Q`. */
  readonly number: string;
  readonly date: Date;
  readonly planId: SubscriptionPlanId;
  readonly billing: BillingCycle;
  readonly amountEur: number;
  readonly method: PaymentMethod;
  /** Últimos cuatro dígitos si se pagó con tarjeta. */
  readonly cardLast4: string | null;
  /** Identificador de la operación en la pasarela (`pm_…` de Stripe o ID del pedido de PayPal). */
  readonly gatewayReference: string | null;
  readonly customerName: string;
  readonly customerEmail: string;
}

export type PaymentErrorReason = 'card-declined' | 'insufficient-funds';

export type PaymentResult =
  | { readonly status: 'success'; readonly receipt: PaymentReceipt }
  | { readonly status: 'error'; readonly reason: PaymentErrorReason };
