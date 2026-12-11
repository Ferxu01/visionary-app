import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  type ElementRef,
  inject,
  Injector,
  input,
  PendingTasks,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { FormField, form, required, validate } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { LanguageComponent } from '@core/components/language/language.component';
import type { LangCode } from '@core/components/language/language.model';
import { NoticeComponent } from '@core/components/notice/notice.component';
import { ThemeComponent } from '@core/components/theme/theme.component';
import type {
  PaymentAuthorization,
  PaymentErrorReason,
  PaymentMethod,
  PaymentReceipt,
} from '@core/models/payment.model';
import type { BillingCycle } from '@core/models/subscription.model';
import { LanguageService } from '@core/services/language.service';
import { PaymentService } from '@core/services/payments/payment.service';
import {
  type PayPalCapture,
  PayPalGatewayService,
  type RenderedPayPalButtons,
} from '@core/services/payments/paypal-gateway.service';
import {
  STRIPE_CARD_FIELDS,
  type StripeCardField,
  type StripeCardForm,
  type StripeFieldChange,
  StripeGatewayService,
} from '@core/services/payments/stripe-gateway.service';
import {
  BILLING_LABEL_KEYS,
  formatPrice,
  getSubscriptionPlan,
  isBillingCycle,
  priceFor,
  yearlySavingsPercent,
} from '@core/services/subscriptions/subscription-plans';
import { ThemeService } from '@core/services/theme.service';
import { UserService } from '@core/services/users.service';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import type { StripeElementStyle } from '@stripe/stripe-js';
import { buildReceiptLines, downloadReceiptPdf } from './payment-receipt';

type WalletMethod = 'apple-pay' | 'google-pay';
type GatewayStatus = 'loading' | 'ready' | 'error';

/** Periodicidad e importe de un cobro: se fijan al empezarlo y no cambian mientras dura. */
interface Charge {
  readonly billing: BillingCycle;
  readonly amountEur: number;
}

interface WalletOption {
  readonly method: WalletMethod;
  readonly labelKey: string;
}

interface StripeFieldState {
  readonly empty: boolean;
  readonly complete: boolean;
  readonly error: string | null;
  readonly touched: boolean;
}

/** Error general del pago: una clave de traducción o un mensaje ya traducido por la pasarela. */
interface PaymentError {
  readonly key: string | null;
  readonly message: string | null;
}

const WALLET_OPTIONS: readonly WalletOption[] = [
  { method: 'apple-pay', labelKey: 'PAY_WITH_APPLE_PAY' },
  { method: 'google-pay', labelKey: 'PAY_WITH_GOOGLE_PAY' },
];

const INITIAL_STRIPE_FIELD: StripeFieldState = {
  empty: true,
  complete: false,
  error: null,
  touched: false,
};

const REQUIRED_KEYS: Record<StripeCardField, string> = {
  cardNumber: 'CARD_NUMBER_REQUIRED',
  expiry: 'CARD_EXPIRY_REQUIRED',
  cvc: 'CARD_CVC_REQUIRED',
};

/** Si Stripe no da un mensaje (campo incompleto sin editar), se usa el nuestro. */
const INCOMPLETE_KEYS: Record<StripeCardField, string> = {
  cardNumber: 'CARD_NUMBER_INVALID',
  expiry: 'CARD_EXPIRY_INVALID',
  cvc: 'CARD_CVC_INVALID',
};

const PAYMENT_ERROR_KEYS: Record<PaymentErrorReason, string> = {
  'card-declined': 'PAYMENT_CARD_DECLINED',
  'insufficient-funds': 'PAYMENT_INSUFFICIENT_FUNDS',
};

/** El plan individual es el único que se contrata desde la web. */
const PLAN = getSubscriptionPlan('individual');

/**
 * Página de pago del plan individual. Tarjeta con Stripe Elements (modo de prueba),
 * PayPal con su SDK en el sandbox, y Apple Pay / Google Pay simulados.
 */
@Component({
  selector: 'app-checkout',
  templateUrl: './checkout.component.html',
  imports: [
    FormField,
    IconComponent,
    LanguageComponent,
    NoticeComponent,
    RouterLink,
    ThemeComponent,
    TranslocoPipe,
  ],
})
export class CheckoutComponent {
  private readonly paymentService = inject(PaymentService);
  private readonly stripeGateway = inject(StripeGatewayService);
  private readonly paypalGateway = inject(PayPalGatewayService);
  private readonly languageService = inject(LanguageService);
  private readonly themeService = inject(ThemeService);
  private readonly userService = inject(UserService);
  private readonly transloco = inject(TranslocoService);
  private readonly injector = inject(Injector);
  private readonly pendingTasks = inject(PendingTasks);

  private readonly successHeading = viewChild<ElementRef<HTMLElement>>('successHeading');
  private readonly holderInput = viewChild<ElementRef<HTMLInputElement>>('holderInput');
  private readonly cardNumberField = viewChild<ElementRef<HTMLElement>>('cardNumberField');
  private readonly cardExpiryField = viewChild<ElementRef<HTMLElement>>('cardExpiryField');
  private readonly cardCvcField = viewChild<ElementRef<HTMLElement>>('cardCvcField');
  private readonly paypalContainer = viewChild<ElementRef<HTMLElement>>('paypalButtons');

  private stripeForm: StripeCardForm | null = null;
  private paypalButtons: RenderedPayPalButtons | null = null;
  private paypalLocale: LangCode | null = null;
  /** Identifica el último renderizado de PayPal: los anteriores se descartan. */
  private paypalRender = 0;
  /** Cobro con el que se creó el pedido de PayPal. */
  private paypalCharge: Charge | null = null;
  private destroyed = false;

  /** Query param `?billing=monthly|yearly`; cualquier otro valor se trata como mensual. */
  readonly billing = input<string>();

  protected readonly plan = PLAN;
  protected readonly testMode = this.paymentService.testMode;
  protected readonly walletOptions = WALLET_OPTIONS;

  protected readonly billingCycle = computed<BillingCycle>(() => {
    const billing = this.billing();
    return isBillingCycle(billing) ? billing : 'monthly';
  });
  protected readonly otherBillingCycle = computed<BillingCycle>(() =>
    this.billingCycle() === 'monthly' ? 'yearly' : 'monthly',
  );
  protected readonly billingLabelKey = computed(() => BILLING_LABEL_KEYS[this.billingCycle()]);
  protected readonly savingsPercent = PLAN.pricing ? yearlySavingsPercent(PLAN.pricing) : 0;

  protected readonly amount = computed(() =>
    PLAN.pricing ? priceFor(PLAN.pricing, this.billingCycle()) : 0,
  );
  protected readonly formattedAmount = computed(() =>
    formatPrice(this.amount(), this.languageService.activeLang()),
  );

  /** El titular es un input propio; número, caducidad y CVC son iframes de Stripe. */
  protected readonly holderModel = signal({ holder: '' });
  protected readonly holderForm = form(this.holderModel, (path) => {
    required(path.holder);
    validate(path.holder, ({ value }) => (value().trim() ? null : { kind: 'blank' }));
  });

  protected readonly stripeStatus = signal<GatewayStatus>('loading');
  protected readonly paypalStatus = signal<GatewayStatus>('loading');
  protected readonly stripeFields = signal<Record<StripeCardField, StripeFieldState>>({
    cardNumber: INITIAL_STRIPE_FIELD,
    expiry: INITIAL_STRIPE_FIELD,
    cvc: INITIAL_STRIPE_FIELD,
  });

  /** Mensajes de error visibles de cada campo, ya traducidos (solo una vez tocado). */
  protected readonly fieldErrors = computed(() => {
    this.languageService.activeLang();
    const holder = this.holderForm.holder();
    const fields = this.stripeFields();
    const stripeError = (field: StripeCardField): string | null => {
      const state = fields[field];
      if (!state.touched || state.complete) return null;
      if (state.empty) return this.translate(REQUIRED_KEYS[field]);
      return state.error ?? this.translate(INCOMPLETE_KEYS[field]);
    };
    return {
      holder: holder.touched() && holder.invalid() ? this.translate('CARD_HOLDER_REQUIRED') : null,
      cardNumber: stripeError('cardNumber'),
      expiry: stripeError('expiry'),
      cvc: stripeError('cvc'),
    };
  });

  protected readonly processingMethod = signal<PaymentMethod | null>(null);
  protected readonly isProcessing = computed(() => this.processingMethod() !== null);
  protected readonly paymentError = signal<PaymentError | null>(null);

  protected readonly receipt = signal<PaymentReceipt | null>(null);
  protected readonly receiptLines = computed(() => {
    const receipt = this.receipt();
    const lang = this.languageService.activeLang();
    return receipt ? buildReceiptLines(receipt, this.translate, lang) : [];
  });

  constructor() {
    afterNextRender(() => {
      void this.mountStripe();
      void this.renderPayPal();
    });

    // Los Elements de Stripe y los botones de PayPal siguen el idioma y el tema de la app.
    effect(() => {
      const locale = this.languageService.activeLang();
      this.themeService.resolvedTheme();
      // Con un pago en curso no se redibuja PayPal (cerraría su ventana): se hace al terminar.
      const busy = this.isProcessing();
      untracked(() =>
        afterNextRender(
          () => {
            this.stripeForm?.update({ locale, style: this.stripeStyle() });
            if (!busy && this.paypalLocale && this.paypalLocale !== locale) {
              void this.renderPayPal();
            }
          },
          { injector: this.injector },
        ),
      );
    });

    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.stripeForm?.destroy();
      void this.paypalButtons?.close().catch(() => undefined);
    });
  }

  protected async onSubmitCard(event: Event): Promise<void> {
    event.preventDefault();
    const stripeForm = this.stripeForm;
    if (this.isProcessing() || !stripeForm) return;

    this.holderForm.holder().markAsTouched();
    this.stripeFields.update((fields) =>
      mapFields(fields, (state) => ({ ...state, touched: true })),
    );
    const invalidField = this.firstInvalidField();
    if (invalidField === 'holder') {
      this.holderInput()?.nativeElement.focus();
      return;
    }
    if (invalidField) {
      stripeForm.focus(invalidField);
      return;
    }

    await this.pay('card', async () => {
      const result = await stripeForm.createPaymentMethod({
        name: this.holderModel().holder.trim(),
        email: this.userService.currentUser().correo,
      });
      if (result.status === 'success') {
        const { paymentMethodId, cardLast4, cardBrand } = result;
        return { method: 'card', paymentMethodId, cardLast4, cardBrand };
      }
      if (result.field) {
        const field = result.field;
        this.stripeFields.update((fields) => ({
          ...fields,
          [field]: { ...fields[field], complete: false, error: result.message },
        }));
      } else {
        this.paymentError.set(
          result.message
            ? { key: null, message: result.message }
            : { key: 'PAYMENT_GATEWAY_ERROR', message: null },
        );
      }
      return null;
    });
  }

  protected async onWalletPay(method: WalletMethod): Promise<void> {
    await this.pay(method, async () => ({ method }));
  }

  protected onDismissError(): void {
    this.paymentError.set(null);
  }

  protected async onDownloadReceipt(): Promise<void> {
    const receipt = this.receipt();
    if (!receipt) return;
    await downloadReceiptPdf(receipt, this.translate, this.languageService.activeLang());
  }

  protected onRetryGateways(): void {
    if (this.stripeStatus() === 'error') void this.mountStripe();
    if (this.paypalStatus() === 'error') void this.renderPayPal();
  }

  private readonly translate = (key: string, params?: Record<string, unknown>): string =>
    this.transloco.translate(key, params);

  private firstInvalidField(): 'holder' | StripeCardField | null {
    if (this.holderForm.holder().invalid()) return 'holder';
    const fields = this.stripeFields();
    return STRIPE_CARD_FIELDS.find((field) => !fields[field].complete) ?? null;
  }

  private async mountStripe(): Promise<void> {
    const containers = {
      cardNumber: this.cardNumberField()?.nativeElement,
      expiry: this.cardExpiryField()?.nativeElement,
      cvc: this.cardCvcField()?.nativeElement,
    };
    if (!containers.cardNumber || !containers.expiry || !containers.cvc) return;

    this.stripeStatus.set('loading');
    try {
      const stripeForm = await this.stripeGateway.createCardForm({
        locale: this.languageService.activeLang(),
        style: this.stripeStyle(),
        onChange: (change) => this.onStripeChange(change),
        onBlur: (field) => this.markStripeTouched(field),
      });
      if (this.destroyed) {
        stripeForm.destroy();
        return;
      }
      stripeForm.mount({
        cardNumber: containers.cardNumber,
        expiry: containers.expiry,
        cvc: containers.cvc,
      });
      this.stripeForm = stripeForm;
      this.stripeStatus.set('ready');
    } catch (error) {
      console.error('No se ha podido cargar Stripe.js', error);
      this.stripeStatus.set('error');
    }
  }

  /**
   * (Re)dibuja los botones de PayPal; se repite al cambiar de idioma. Cada vez usa un
   * elemento nuevo, así un renderizado anterior que aún no ha terminado no duplica botones.
   */
  private async renderPayPal(): Promise<void> {
    const container = this.paypalContainer()?.nativeElement;
    if (!container) return;

    const locale = this.languageService.activeLang();
    this.paypalLocale = locale;
    this.paypalStatus.set('loading');
    const render = ++this.paypalRender;
    const isOutdated = (): boolean => this.destroyed || render !== this.paypalRender;
    try {
      await this.paypalButtons?.close().catch(() => undefined);
      if (isOutdated()) return;
      this.paypalButtons = null;
      const host = container.ownerDocument.createElement('div');
      container.replaceChildren(host);
      const buttons = await this.paypalGateway.renderButtons(host, {
        locale,
        order: () => {
          this.paypalCharge = this.currentCharge();
          return {
            amountEur: this.paypalCharge.amountEur,
            description: `Visionary · ${this.translate(PLAN.nameKey)} · ${this.translate(this.billingLabelKey())}`,
          };
        },
        onClick: () => {
          this.paymentError.set(null);
          this.processingMethod.set('paypal');
        },
        onApprove: (capture) => this.onPayPalApproved(capture),
        onCancel: () => {
          this.processingMethod.set(null);
          this.paymentError.set({ key: 'PAYMENT_PAYPAL_CANCELLED', message: null });
        },
        onError: () => {
          this.processingMethod.set(null);
          this.paymentError.set({ key: 'PAYMENT_PAYPAL_ERROR', message: null });
        },
      });
      if (isOutdated()) {
        void buttons.close().catch(() => undefined);
        return;
      }
      this.paypalButtons = buttons;
      this.paypalStatus.set('ready');
    } catch (error) {
      if (isOutdated()) return;
      console.error('No se ha podido cargar el SDK de PayPal', error);
      this.paypalStatus.set('error');
    }
  }

  private async onPayPalApproved(capture: PayPalCapture): Promise<void> {
    // El dinero ya está capturado: se completa siempre, sin la protección de `pay`.
    this.processingMethod.set('paypal');
    await this.complete(
      async () => ({
        method: 'paypal',
        orderId: capture.orderId,
        payerEmail: capture.payerEmail,
      }),
      this.paypalCharge ?? this.currentCharge(),
    );
  }

  private currentCharge(): Charge {
    return { billing: this.billingCycle(), amountEur: this.amount() };
  }

  private onStripeChange(change: StripeFieldChange): void {
    this.stripeFields.update((fields) => ({
      ...fields,
      [change.field]: {
        ...fields[change.field],
        empty: change.empty,
        complete: change.complete,
        error: change.error,
      },
    }));
  }

  private markStripeTouched(field: StripeCardField): void {
    this.stripeFields.update((fields) => ({
      ...fields,
      [field]: { ...fields[field], touched: true },
    }));
  }

  /** Inicia un pago con tarjeta o monedero; se ignora si ya hay otro en curso. */
  private async pay(
    method: PaymentMethod,
    authorize: () => Promise<PaymentAuthorization | null>,
  ): Promise<void> {
    if (this.isProcessing()) return;
    this.processingMethod.set(method);
    await this.complete(authorize, this.currentCharge());
  }

  /**
   * Autoriza el pago con la pasarela (`authorize` devuelve `null` si no se pudo) y lo completa.
   * Es una tarea pendiente: la app no se considera estable hasta que responde la pasarela.
   */
  private async complete(
    authorize: () => Promise<PaymentAuthorization | null>,
    charge: Charge,
  ): Promise<void> {
    this.paymentError.set(null);

    const removePendingTask = this.pendingTasks.add();
    try {
      const authorization = await authorize();
      if (!authorization) return;

      const result = await this.paymentService.pay({
        planId: PLAN.id,
        ...charge,
        authorization,
      });
      if (result.status === 'error') {
        this.paymentError.set({ key: PAYMENT_ERROR_KEYS[result.reason], message: null });
        return;
      }
      this.receipt.set(result.receipt);
      this.releaseGateways();
      // El formulario desaparece: el foco pasa al mensaje de bienvenida.
      afterNextRender(() => this.successHeading()?.nativeElement.focus(), {
        injector: this.injector,
      });
    } catch (error) {
      console.error('Error al procesar el pago', error);
      this.paymentError.set({ key: 'PAYMENT_GATEWAY_ERROR', message: null });
    } finally {
      this.processingMethod.set(null);
      removePendingTask();
    }
  }

  /** Tras pagar, el formulario se oculta: se liberan los iframes de Stripe y PayPal. */
  private releaseGateways(): void {
    this.stripeForm?.destroy();
    this.stripeForm = null;
    void this.paypalButtons?.close().catch(() => undefined);
    this.paypalButtons = null;
    this.paypalLocale = null;
  }

  /** Estilo de los iframes de Stripe a partir del input del titular (mismo tema y tipografía). */
  private stripeStyle(): StripeElementStyle {
    const reference = this.holderInput()?.nativeElement;
    if (!reference) return {};
    const view = reference.ownerDocument.defaultView;
    const computedStyle = view?.getComputedStyle(reference);
    const rootStyle = view?.getComputedStyle(reference.ownerDocument.documentElement);
    const token = (name: string, fallback: string): string =>
      rootStyle?.getPropertyValue(name).trim() || fallback;
    return {
      base: {
        color: computedStyle?.color || token('--text-primary', '#1f2937'),
        fontFamily: computedStyle?.fontFamily,
        fontSize: computedStyle?.fontSize,
        iconColor: token('--text-muted', '#6b7280'),
        '::placeholder': { color: token('--text-subtle', '#9ca3af') },
      },
      invalid: {
        color: token('--color-danger', '#b91c1c'),
        iconColor: token('--color-danger', '#b91c1c'),
      },
    };
  }
}

function mapFields(
  fields: Record<StripeCardField, StripeFieldState>,
  map: (state: StripeFieldState) => StripeFieldState,
): Record<StripeCardField, StripeFieldState> {
  return {
    cardNumber: map(fields.cardNumber),
    expiry: map(fields.expiry),
    cvc: map(fields.cvc),
  };
}
