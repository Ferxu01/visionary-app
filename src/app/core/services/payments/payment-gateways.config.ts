import { InjectionToken } from '@angular/core';

/**
 * Credenciales PÚBLICAS de las pasarelas. Solo se admiten credenciales de prueba:
 * - Stripe: la clave publicable debe empezar por `pk_test_` (se comprueba antes de cargar Stripe.js).
 * - PayPal: el SDK se carga siempre desde el entorno `sandbox`, que rechaza los client ID de producción.
 *
 * Son las credenciales de las cuentas de prueba del proyecto: la clave `pk_test_…`
 * (dashboard.stripe.com/test/apikeys) y el client ID de sandbox (developer.paypal.com →
 * Apps & Credentials → Sandbox). Nunca pongas aquí claves secretas.
 */
export interface PaymentGatewaysConfig {
  readonly stripePublishableKey: string;
  readonly paypalClientId: string;
}

export const DEFAULT_PAYMENT_GATEWAYS_CONFIG: PaymentGatewaysConfig = {
  stripePublishableKey:
    'pk_test_51UegNoRU9naMl3m42ifm98ppShnD0EP8TJU5e3V5S7YVvbc0dYqN83XiUxvXUk0FlmJ6u3bnfO87oQn9QYQNrCuF00ga3hkTOG',
  paypalClientId:
    'BAAdQzowsBIU5JcI6lyzGSlhwxo0TzA9BKTGDqnpqbtMCyNTTdmvr3Yrf3K4tCWs6nz0J1-lzhQhR54B7I',
};

export const PAYMENT_GATEWAYS_CONFIG = new InjectionToken<PaymentGatewaysConfig>(
  'PAYMENT_GATEWAYS_CONFIG',
  { providedIn: 'root', factory: () => DEFAULT_PAYMENT_GATEWAYS_CONFIG },
);

/** Moneda en la que se cobran las suscripciones. */
export const PAYMENT_CURRENCY = 'EUR';

export function isStripeTestKey(key: string): boolean {
  return key.startsWith('pk_test_');
}

/** Impide arrancar Stripe con una clave de producción (`pk_live_…`) o con una clave secreta. */
export function assertStripeTestKey(key: string): void {
  if (!isStripeTestKey(key)) {
    throw new Error(
      'Stripe solo puede usarse en modo de prueba: configura una clave publicable "pk_test_…".',
    );
  }
}
