import { TestBed } from '@angular/core/testing';
import { assertStripeTestKey, PAYMENT_GATEWAYS_CONFIG } from './payment-gateways.config';
import { fieldForErrorCode, StripeGatewayService } from './stripe-gateway.service';

describe('assertStripeTestKey', () => {
  it('accepts test publishable keys', () => {
    expect(() => assertStripeTestKey('pk_test_123')).not.toThrow();
  });

  it.each(['pk_live_123', 'sk_test_123', 'sk_live_123', ''])('rejects %s', (key) => {
    expect(() => assertStripeTestKey(key)).toThrow();
  });
});

describe('StripeGatewayService', () => {
  it('refuses to load Stripe.js with a live key', async () => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: PAYMENT_GATEWAYS_CONFIG,
          useValue: { stripePublishableKey: 'pk_live_123', paypalClientId: 'sb' },
        },
      ],
    });
    await expect(TestBed.inject(StripeGatewayService).load()).rejects.toThrow(/pk_test_/);
  });
});

describe('fieldForErrorCode', () => {
  it.each([
    ['incomplete_number', 'cardNumber'],
    ['invalid_number', 'cardNumber'],
    ['invalid_expiry_year_past', 'expiry'],
    ['incomplete_cvc', 'cvc'],
    ['card_declined', null],
    [undefined, null],
  ])('maps %s to %s', (code, field) => {
    expect(fieldForErrorCode(code)).toBe(field);
  });
});
