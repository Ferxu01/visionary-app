import { inject, Injectable } from '@angular/core';
import type { LangCode } from '@core/components/language/language.model';
import type {
  Stripe,
  StripeCardCvcElement,
  StripeCardExpiryElement,
  StripeCardNumberElement,
  StripeElementChangeEvent,
  StripeElements,
  StripeElementStyle,
} from '@stripe/stripe-js';
import { assertStripeTestKey, PAYMENT_GATEWAYS_CONFIG } from './payment-gateways.config';

/** Campos de tarjeta que recoge Stripe Elements (el titular es un input normal). */
export type StripeCardField = 'cardNumber' | 'expiry' | 'cvc';

export const STRIPE_CARD_FIELDS: readonly StripeCardField[] = ['cardNumber', 'expiry', 'cvc'];

export interface StripeFieldChange {
  readonly field: StripeCardField;
  readonly empty: boolean;
  readonly complete: boolean;
  /** Mensaje de validación de Stripe, ya traducido al idioma de los Elements. */
  readonly error: string | null;
}

export interface StripeCardFormOptions {
  readonly locale: LangCode;
  readonly style: StripeElementStyle;
  readonly onChange: (change: StripeFieldChange) => void;
  readonly onBlur: (field: StripeCardField) => void;
}

export type StripePaymentMethodResult =
  | {
      readonly status: 'success';
      readonly paymentMethodId: string;
      readonly cardLast4: string;
      readonly cardBrand: string;
    }
  | {
      readonly status: 'error';
      /** Campo al que pertenece el error de validación, si lo hay. */
      readonly field: StripeCardField | null;
      readonly message: string | null;
    };

/** Formulario de tarjeta montado con Stripe Elements (número, caducidad y CVC en iframes de Stripe). */
export interface StripeCardForm {
  mount(containers: Record<StripeCardField, HTMLElement>): void;
  update(options: Pick<StripeCardFormOptions, 'locale' | 'style'>): void;
  focus(field: StripeCardField): void;
  /** Crea un PaymentMethod de prueba (`pm_…`) con los datos introducidos. No cobra nada. */
  createPaymentMethod(billing: {
    readonly name: string;
    readonly email: string;
  }): Promise<StripePaymentMethodResult>;
  clear(): void;
  destroy(): void;
}

const ELEMENT_FIELD: Readonly<Record<string, StripeCardField>> = {
  cardNumber: 'cardNumber',
  cardExpiry: 'expiry',
  cardCvc: 'cvc',
};

/** Clases BEM que Stripe añade al contenedor de cada campo según su estado. */
const FIELD_CLASSES = {
  base: 'checkout__stripe-field',
  focus: 'checkout__stripe-field--focus',
  invalid: 'checkout__stripe-field--invalid',
  complete: 'checkout__stripe-field--complete',
};

/**
 * Integración con Stripe.js en MODO DE PRUEBA. Los datos de la tarjeta nunca pasan por la app:
 * los recogen los iframes de Stripe Elements y se tokenizan en un PaymentMethod de prueba.
 * Cobrar ese PaymentMethod requiere un PaymentIntent, que solo puede crearse en un servidor
 * con la clave secreta; sin backend ese último paso lo simula `PaymentService`.
 */
@Injectable({ providedIn: 'root' })
export class StripeGatewayService {
  private readonly config = inject(PAYMENT_GATEWAYS_CONFIG);
  private stripe: Promise<Stripe> | null = null;

  /** Carga Stripe.js una sola vez (desde js.stripe.com, como exige Stripe). */
  load(): Promise<Stripe> {
    this.stripe ??= this.loadStripe().catch((error: unknown) => {
      this.stripe = null;
      throw error;
    });
    return this.stripe;
  }

  async createCardForm(options: StripeCardFormOptions): Promise<StripeCardForm> {
    const stripe = await this.load();
    const elements = stripe.elements({ locale: options.locale });
    const common = { style: options.style, classes: FIELD_CLASSES };
    const fields = {
      cardNumber: elements.create('cardNumber', { ...common, showIcon: true, disableLink: true }),
      expiry: elements.create('cardExpiry', common),
      cvc: elements.create('cardCvc', common),
    };
    for (const field of STRIPE_CARD_FIELDS) {
      const element = fields[field] as StripeCardNumberElement;
      element.on('change', (event: StripeElementChangeEvent) =>
        options.onChange({
          field: ELEMENT_FIELD[event.elementType] ?? field,
          empty: event.empty,
          complete: event.complete,
          error: event.error?.message ?? null,
        }),
      );
      element.on('blur', () => options.onBlur(field));
    }
    return new StripeElementsCardForm(stripe, elements, fields);
  }

  private async loadStripe(): Promise<Stripe> {
    assertStripeTestKey(this.config.stripePublishableKey);
    const { loadStripe } = await import('@stripe/stripe-js');
    const stripe = await loadStripe(this.config.stripePublishableKey);
    if (!stripe) throw new Error('Stripe.js no está disponible en este entorno.');
    return stripe;
  }
}

class StripeElementsCardForm implements StripeCardForm {
  constructor(
    private readonly stripe: Stripe,
    private readonly elements: StripeElements,
    private readonly fields: {
      readonly cardNumber: StripeCardNumberElement;
      readonly expiry: StripeCardExpiryElement;
      readonly cvc: StripeCardCvcElement;
    },
  ) {}

  mount(containers: Record<StripeCardField, HTMLElement>): void {
    this.fields.cardNumber.mount(containers.cardNumber);
    this.fields.expiry.mount(containers.expiry);
    this.fields.cvc.mount(containers.cvc);
  }

  update({ locale, style }: Pick<StripeCardFormOptions, 'locale' | 'style'>): void {
    this.elements.update({ locale });
    this.fields.cardNumber.update({ style });
    this.fields.expiry.update({ style });
    this.fields.cvc.update({ style });
  }

  focus(field: StripeCardField): void {
    this.fields[field].focus();
  }

  async createPaymentMethod(billing: {
    readonly name: string;
    readonly email: string;
  }): Promise<StripePaymentMethodResult> {
    const { paymentMethod, error } = await this.stripe.createPaymentMethod({
      type: 'card',
      card: this.fields.cardNumber,
      billing_details: { name: billing.name, email: billing.email },
    });
    if (error || !paymentMethod?.card) {
      return {
        status: 'error',
        field: error?.type === 'validation_error' ? fieldForErrorCode(error.code) : null,
        message: error?.message ?? null,
      };
    }
    return {
      status: 'success',
      paymentMethodId: paymentMethod.id,
      cardLast4: paymentMethod.card.last4,
      cardBrand: paymentMethod.card.brand,
    };
  }

  clear(): void {
    this.fields.cardNumber.clear();
    this.fields.expiry.clear();
    this.fields.cvc.clear();
  }

  destroy(): void {
    this.fields.cardNumber.destroy();
    this.fields.expiry.destroy();
    this.fields.cvc.destroy();
  }
}

/** Relaciona los códigos de validación de Stripe (`incomplete_number`, `invalid_expiry_year`…) con su campo. */
export function fieldForErrorCode(code: string | undefined): StripeCardField | null {
  if (!code) return null;
  if (code.includes('number')) return 'cardNumber';
  if (code.includes('expiry')) return 'expiry';
  if (code.includes('cvc')) return 'cvc';
  return null;
}
