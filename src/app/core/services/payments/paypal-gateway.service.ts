import { inject, Injectable } from '@angular/core';
import type { LangCode } from '@core/components/language/language.model';
import type { PayPalButtonsComponent, PayPalNamespace } from '@paypal/paypal-js';
import { PAYMENT_CURRENCY, PAYMENT_GATEWAYS_CONFIG } from './payment-gateways.config';

export interface PayPalOrder {
  readonly amountEur: number;
  readonly description: string;
}

/** Datos del pedido de PayPal ya capturado en el sandbox. */
export interface PayPalCapture {
  readonly orderId: string;
  readonly payerEmail: string | null;
}

export interface PayPalButtonsOptions {
  readonly locale: LangCode;
  readonly order: () => PayPalOrder;
  readonly onClick: () => void;
  readonly onApprove: (capture: PayPalCapture) => void | Promise<void>;
  readonly onCancel: () => void;
  readonly onError: () => void;
}

export interface RenderedPayPalButtons {
  close(): Promise<void>;
}

const PAYPAL_LOCALES: Record<LangCode, string> = { es: 'es_ES', en: 'en_US' };

/**
 * Integración con el PayPal JS SDK en el SANDBOX: el SDK se carga siempre con
 * `environment: 'sandbox'` (sandbox.paypal.com), que solo acepta client ID de sandbox,
 * así que es imposible cobrar dinero real. El pedido se crea y se captura desde el cliente
 * (`actions.order.create` / `actions.order.capture`), algo que PayPal permite sin servidor.
 */
@Injectable({ providedIn: 'root' })
export class PayPalGatewayService {
  private readonly config = inject(PAYMENT_GATEWAYS_CONFIG);

  async renderButtons(
    container: HTMLElement,
    options: PayPalButtonsOptions,
  ): Promise<RenderedPayPalButtons> {
    const paypal = await this.load(options.locale);
    if (!paypal.Buttons || !paypal.FUNDING) throw new Error('PayPal Buttons no está disponible.');

    const buttons: PayPalButtonsComponent = paypal.Buttons({
      // Solo el botón de PayPal: la tarjeta ya se paga con Stripe.
      fundingSource: paypal.FUNDING['PAYPAL'],
      // En `horizontal` PayPal reserva la mitad del ancho para un segundo botón; `vertical` ocupa todo.
      style: { layout: 'vertical', color: 'gold', shape: 'rect', label: 'paypal', height: 44 },
      onClick: () => options.onClick(),
      createOrder: (_data, actions) => {
        const order = options.order();
        return actions.order.create({
          intent: 'CAPTURE',
          purchase_units: [
            {
              description: order.description,
              amount: { currency_code: PAYMENT_CURRENCY, value: order.amountEur.toFixed(2) },
            },
          ],
          application_context: { shipping_preference: 'NO_SHIPPING' },
        });
      },
      onApprove: async (_data, actions) => {
        const order = await actions.order?.capture();
        if (!order?.id) throw new Error('PayPal no ha devuelto el pedido capturado.');
        await options.onApprove({
          orderId: order.id,
          payerEmail: order.payer?.email_address ?? null,
        });
      },
      onCancel: () => options.onCancel(),
      onError: () => options.onError(),
    });

    await buttons.render(container);
    return { close: () => buttons.close() };
  }

  private async load(locale: LangCode): Promise<PayPalNamespace> {
    const { loadScript } = await import('@paypal/paypal-js');
    const paypal = await loadScript({
      environment: 'sandbox',
      clientId: this.config.paypalClientId,
      currency: PAYMENT_CURRENCY,
      intent: 'capture',
      components: 'buttons',
      locale: PAYPAL_LOCALES[locale],
    });
    if (!paypal) throw new Error('El SDK de PayPal no está disponible en este entorno.');
    return paypal;
  }
}
