import { inject, Injectable, InjectionToken } from '@angular/core';
import type {
  PaymentAuthorization,
  PaymentErrorReason,
  PaymentReceipt,
  PaymentRequest,
  PaymentResult,
} from '@core/models/payment.model';
import { UserService } from '../users.service';

/** Tiempo simulado que tarda en confirmarse el cobro (en los tests se pone a 0). */
export const PAYMENT_PROCESSING_DELAY_MS = new InjectionToken<number>(
  'PAYMENT_PROCESSING_DELAY_MS',
  {
    providedIn: 'root',
    factory: () => 800,
  },
);

/**
 * Resultado del cobro según los últimos dígitos de las tarjetas de prueba de Stripe
 * (4000 0000 0000 0002 y 4000 0000 0000 9995). Cualquier otra tarjeta se acepta.
 */
export const TEST_CARD_OUTCOMES: Readonly<Record<string, PaymentErrorReason>> = {
  '0002': 'card-declined',
  '9995': 'insufficient-funds',
};

/**
 * Completa la suscripción en MODO DE PRUEBA, una vez autorizada por la pasarela:
 * - PayPal: el pedido ya se ha capturado en el sandbox; solo se emite el recibo.
 * - Tarjeta: Stripe.js ha creado un PaymentMethod de prueba. Cobrarlo exige un PaymentIntent
 *   creado en un servidor con la clave secreta, así que aquí se simula esa confirmación
 *   (incluidos los rechazos de las tarjetas de prueba).
 * - Apple Pay y Google Pay: simulados por completo.
 * Ningún camino mueve dinero real.
 */
@Injectable({ providedIn: 'root' })
export class PaymentService {
  private readonly userService = inject(UserService);
  private readonly processingDelayMs = inject(PAYMENT_PROCESSING_DELAY_MS);

  readonly testMode = true;

  async pay(request: PaymentRequest): Promise<PaymentResult> {
    const { authorization } = request;
    if (authorization.method !== 'paypal') {
      await new Promise((resolve) => setTimeout(resolve, this.processingDelayMs));
    }
    if (authorization.method === 'card') {
      const declined = TEST_CARD_OUTCOMES[authorization.cardLast4];
      if (declined) return { status: 'error', reason: declined };
    }
    return { status: 'success', receipt: this.createReceipt(request) };
  }

  private createReceipt(request: PaymentRequest): PaymentReceipt {
    const date = new Date();
    const user = this.userService.currentUser();
    const { authorization } = request;
    return {
      number: createReceiptNumber(date),
      date,
      planId: request.planId,
      billing: request.billing,
      amountEur: request.amountEur,
      method: authorization.method,
      cardLast4: authorization.method === 'card' ? authorization.cardLast4 : null,
      gatewayReference: gatewayReference(authorization),
      customerName: `${user.nombre} ${user.apellidos}`.trim(),
      customerEmail: user.correo,
    };
  }
}

function gatewayReference(authorization: PaymentAuthorization): string | null {
  switch (authorization.method) {
    case 'card':
      return authorization.paymentMethodId;
    case 'paypal':
      return authorization.orderId;
    default:
      return null;
  }
}

const RECEIPT_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** `VIS-AAAAMMDD-XXXXXX`. */
export function createReceiptNumber(date: Date): string {
  const day = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('');
  const random = Array.from(
    crypto.getRandomValues(new Uint32Array(6)),
    (value) => RECEIPT_ALPHABET[value % RECEIPT_ALPHABET.length],
  ).join('');
  return `VIS-${day}-${random}`;
}
