import { NO_ERRORS_SCHEMA } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LanguageComponent } from '@core/components/language/language.component';
import { ThemeComponent } from '@core/components/theme/theme.component';
import { IconService } from '@core/services/icon.service';
import { PAYMENT_PROCESSING_DELAY_MS } from '@core/services/payments/payment.service';
import {
  type PayPalButtonsOptions,
  PayPalGatewayService,
} from '@core/services/payments/paypal-gateway.service';
import {
  STRIPE_CARD_FIELDS,
  type StripeCardForm,
  type StripeCardFormOptions,
  StripeGatewayService,
  type StripePaymentMethodResult,
} from '@core/services/payments/stripe-gateway.service';
import { provideTransloco, type Translation, type TranslocoLoader } from '@jsverse/transloco';
import { of } from 'rxjs';
import { CheckoutComponent } from './checkout.component';

class EmptyLoader implements TranslocoLoader {
  getTranslation() {
    return of<Translation>({});
  }
}

/** Stripe Elements de mentira: los tests emiten los eventos `change` a mano. */
class FakeStripeGateway {
  options: StripeCardFormOptions | null = null;
  paymentMethod: StripePaymentMethodResult = {
    status: 'success',
    paymentMethodId: 'pm_test_123',
    cardLast4: '4242',
    cardBrand: 'visa',
  };
  readonly form: StripeCardForm = {
    mount: () => undefined,
    update: () => undefined,
    focus: () => undefined,
    clear: () => undefined,
    destroy: () => undefined,
    createPaymentMethod: async () => this.paymentMethod,
  };

  async createCardForm(options: StripeCardFormOptions): Promise<StripeCardForm> {
    this.options = options;
    return this.form;
  }

  completeCard(): void {
    for (const field of STRIPE_CARD_FIELDS) {
      this.options?.onChange({ field, empty: false, complete: true, error: null });
    }
  }
}

class FakePayPalGateway {
  options: PayPalButtonsOptions | null = null;

  async renderButtons(_container: HTMLElement, options: PayPalButtonsOptions) {
    this.options = options;
    return { close: async () => undefined };
  }
}

describe('CheckoutComponent', () => {
  let fixture: ComponentFixture<CheckoutComponent>;
  let stripe: FakeStripeGateway;
  let paypal: FakePayPalGateway;

  const element = (): HTMLElement => fixture.nativeElement;
  const text = (): string => element().textContent ?? '';
  const submit = (): HTMLButtonElement => {
    const found = element().querySelector<HTMLButtonElement>('button[type="submit"]');
    if (!found) throw new Error('Missing submit button');
    return found;
  };

  async function fillCard(lastDigits = '4242'): Promise<void> {
    const holder = element().querySelector<HTMLInputElement>('#cardHolder');
    if (!holder) throw new Error('Missing #cardHolder');
    holder.value = 'Ada Lovelace';
    holder.dispatchEvent(new Event('input'));
    stripe.completeCard();
    stripe.paymentMethod = {
      status: 'success',
      paymentMethodId: 'pm_test_123',
      cardLast4: lastDigits,
      cardBrand: 'visa',
    };
    await fixture.whenStable();
  }

  async function pay(): Promise<void> {
    submit().click();
    await fixture.whenStable();
  }

  async function createComponent(billing?: string): Promise<void> {
    fixture = TestBed.createComponent(CheckoutComponent);
    if (billing) fixture.componentRef.setInput('billing', billing);
    await fixture.whenStable();
  }

  beforeEach(() => {
    stripe = new FakeStripeGateway();
    paypal = new FakePayPalGateway();
    TestBed.configureTestingModule({
      imports: [CheckoutComponent],
      providers: [
        provideRouter([]),
        { provide: IconService, useValue: { get: () => of('') } },
        { provide: PAYMENT_PROCESSING_DELAY_MS, useValue: 0 },
        { provide: StripeGatewayService, useValue: stripe },
        { provide: PayPalGatewayService, useValue: paypal },
        provideTransloco({
          config: { availableLangs: ['es'], defaultLang: 'es' },
          loader: EmptyLoader,
        }),
      ],
    });
    // Los selectores de tema e idioma no forman parte de lo que se prueba.
    TestBed.overrideComponent(CheckoutComponent, {
      remove: { imports: [ThemeComponent, LanguageComponent] },
      add: { schemas: [NO_ERRORS_SCHEMA] },
    });
  });

  it('mounts the Stripe card fields and renders the PayPal buttons', async () => {
    await createComponent();

    expect(stripe.options).not.toBeNull();
    expect(paypal.options).not.toBeNull();
    expect(submit().disabled).toBe(false);
  });

  it('shows the required errors when paying with an empty form', async () => {
    await createComponent();
    await pay();

    for (const id of ['cardHolderError', 'cardNumberError', 'cardExpiryError', 'cardCvcError']) {
      expect(element().querySelector(`#${id}`)).not.toBeNull();
    }
    expect(text()).toContain('CARD_NUMBER_REQUIRED');
  });

  it('shows the validation message returned by Stripe', async () => {
    await createComponent();
    stripe.options?.onChange({
      field: 'cardNumber',
      empty: false,
      complete: false,
      error: 'Your card number is invalid.',
    });
    stripe.options?.onBlur('cardNumber');
    await fixture.whenStable();

    expect(element().querySelector('#cardNumberError')?.textContent).toContain(
      'Your card number is invalid.',
    );
  });

  it('shows an error notice when the test card is declined', async () => {
    await createComponent();
    await fillCard('0002');
    await pay();

    expect(element().querySelector('.notice--error')?.textContent).toContain(
      'PAYMENT_CARD_DECLINED',
    );
    expect(element().querySelector('form')).not.toBeNull();
  });

  it('shows the Stripe error when the payment method cannot be created', async () => {
    await createComponent();
    await fillCard();
    stripe.paymentMethod = { status: 'error', field: null, message: 'Stripe is unavailable.' };
    await pay();

    expect(element().querySelector('.notice--error')?.textContent).toContain(
      'Stripe is unavailable.',
    );
  });

  it('hides the form and shows the welcome message after paying by card', async () => {
    await createComponent('yearly');
    await fillCard();
    await pay();

    expect(element().querySelector('form')).toBeNull();
    expect(element().querySelector('.checkout-success')).not.toBeNull();
    expect(text()).toContain('CHECKOUT_WELCOME_TITLE');
    expect(text()).toContain('pm_test_123');
    expect(text().replace(/\s/g, ' ')).toContain('200 €');
  });

  it('creates the PayPal order with the selected amount and completes it on approval', async () => {
    await createComponent('yearly');
    expect(paypal.options?.order().amountEur).toBe(200);

    await paypal.options?.onApprove({ orderId: 'PAYPAL-ORDER-1', payerEmail: null });
    await fixture.whenStable();

    expect(element().querySelector('.checkout-success')).not.toBeNull();
    expect(text()).toContain('PAYMENT_METHOD_PAYPAL');
    expect(text()).toContain('PAYPAL-ORDER-1');
  });

  it('tells the user when the PayPal payment is cancelled', async () => {
    await createComponent();
    paypal.options?.onCancel();
    await fixture.whenStable();

    expect(text()).toContain('PAYMENT_PAYPAL_CANCELLED');
    expect(element().querySelector('.checkout-success')).toBeNull();
  });

  it('keeps the amount of the PayPal order even if the billing changes before approval', async () => {
    await createComponent('yearly');
    paypal.options?.onClick();
    paypal.options?.order();
    fixture.componentRef.setInput('billing', 'monthly');
    await fixture.whenStable();

    await paypal.options?.onApprove({ orderId: 'PAYPAL-ORDER-2', payerEmail: null });
    await fixture.whenStable();

    expect(text().replace(/\s/g, ' ')).toContain('200 €');
    expect(text()).toContain('BILLING_YEARLY');
  });

  it('blocks the other payment options while PayPal is open', async () => {
    await createComponent();
    paypal.options?.onClick();
    await fixture.whenStable();

    expect(submit().disabled).toBe(true);
    expect(element().querySelector('.checkout-summary__switch')?.getAttribute('href')).toBeNull();

    paypal.options?.onCancel();
    await fixture.whenStable();

    expect(submit().disabled).toBe(false);
  });

  it('pays with a simulated wallet without filling in the card', async () => {
    await createComponent();
    element().querySelector<HTMLButtonElement>('.express-pay__button--google-pay')?.click();
    await fixture.whenStable();

    expect(element().querySelector('.checkout-success')).not.toBeNull();
    expect(text()).toContain('PAYMENT_METHOD_GOOGLE_PAY');
  });
});
