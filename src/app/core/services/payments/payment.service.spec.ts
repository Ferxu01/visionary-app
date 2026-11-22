import { TestBed } from '@angular/core/testing';
import type { PaymentAuthorization, PaymentRequest } from '@core/models/payment.model';
import {
  createReceiptNumber,
  PAYMENT_PROCESSING_DELAY_MS,
  PaymentService,
} from './payment.service';

const card = (cardLast4: string): PaymentAuthorization => ({
  method: 'card',
  paymentMethodId: 'pm_test_123',
  cardLast4,
  cardBrand: 'visa',
});

const request = (authorization: PaymentAuthorization = card('4242')): PaymentRequest => ({
  planId: 'individual',
  billing: 'monthly',
  amountEur: 25,
  authorization,
});

describe('PaymentService (test mode)', () => {
  let service: PaymentService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: PAYMENT_PROCESSING_DELAY_MS, useValue: 0 }],
    });
    service = TestBed.inject(PaymentService);
  });

  it('completes a Stripe card payment and returns a receipt', async () => {
    const result = await service.pay(request());
    expect(result.status).toBe('success');
    if (result.status !== 'success') return;
    expect(result.receipt).toMatchObject({
      planId: 'individual',
      billing: 'monthly',
      amountEur: 25,
      method: 'card',
      cardLast4: '4242',
      gatewayReference: 'pm_test_123',
    });
    expect(result.receipt.number).toMatch(/^VIS-\d{8}-[A-Z2-9]{6}$/);
  });

  it.each([
    ['0002', 'card-declined'],
    ['9995', 'insufficient-funds'],
  ])('rejects the Stripe test card ending in %s with %s', async (last4, reason) => {
    expect(await service.pay(request(card(last4)))).toEqual({ status: 'error', reason });
  });

  it('records the PayPal order captured in the sandbox', async () => {
    const result = await service.pay(
      request({ method: 'paypal', orderId: 'PAYPAL-ORDER-1', payerEmail: 'buyer@example.com' }),
    );
    expect(result.status).toBe('success');
    if (result.status !== 'success') return;
    expect(result.receipt).toMatchObject({
      method: 'paypal',
      cardLast4: null,
      gatewayReference: 'PAYPAL-ORDER-1',
    });
  });

  it('accepts simulated wallet payments without a gateway reference', async () => {
    const result = await service.pay(request({ method: 'apple-pay' }));
    expect(result.status).toBe('success');
    if (result.status === 'success') expect(result.receipt.gatewayReference).toBeNull();
  });
});

describe('createReceiptNumber', () => {
  it('includes the date', () => {
    expect(createReceiptNumber(new Date(2026, 10, 2))).toMatch(/^VIS-20261102-/);
  });
});
