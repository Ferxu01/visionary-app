import type { PaymentReceipt } from '@core/models/payment.model';
import { buildReceiptLines, receiptPeriod, subscriptionLabel } from './payment-receipt';

const receipt: PaymentReceipt = {
  number: 'VIS-20261122-ABC234',
  date: new Date(2026, 10, 22, 10, 30),
  planId: 'individual',
  billing: 'monthly',
  amountEur: 25,
  method: 'card',
  cardLast4: '4242',
  gatewayReference: 'pm_test_123',
  customerName: 'Ada Lovelace',
  customerEmail: 'ada@example.com',
};

const t = (key: string) => key;

describe('receiptPeriod', () => {
  it('ends on the last day of the next month when that day does not exist', () => {
    const { end } = receiptPeriod(new Date(2027, 0, 31), 'monthly');

    expect([end.getFullYear(), end.getMonth(), end.getDate()]).toEqual([2027, 1, 28]);
  });
});

describe('buildReceiptLines', () => {
  it('lists number, date, customer, subscription, payment method, reference and amount', () => {
    const lines = buildReceiptLines(receipt, t, 'es');
    expect(lines.map((line) => line.label)).toEqual([
      'RECEIPT_NUMBER',
      'RECEIPT_DATE',
      'RECEIPT_CUSTOMER',
      'RECEIPT_SUBSCRIPTION',
      'RECEIPT_PAYMENT_METHOD',
      'RECEIPT_GATEWAY_REFERENCE',
      'RECEIPT_AMOUNT',
    ]);
    const values = lines.map((line) => line.value.replace(/\s/g, ' '));
    expect(values[0]).toBe('VIS-20261122-ABC234');
    expect(values[1]).toContain('2026');
    expect(values[2]).toBe('Ada Lovelace (ada@example.com)');
    expect(values[3]).toBe('PLAN_INDIVIDUAL · BILLING_MONTHLY');
    expect(values[4]).toBe('PAYMENT_METHOD_CARD •••• 4242');
    expect(values[5]).toBe('pm_test_123');
    expect(values[6]).toBe('25 €');
  });

  it('omits the card digits and the reference for simulated wallets', () => {
    const lines = buildReceiptLines(
      { ...receipt, method: 'apple-pay', cardLast4: null, gatewayReference: null },
      t,
      'es',
    );
    expect(lines[4].value).toBe('PAYMENT_METHOD_APPLE_PAY');
    expect(lines.map((line) => line.label)).not.toContain('RECEIPT_GATEWAY_REFERENCE');
  });
});

describe('receiptPeriod', () => {
  it('covers one month or one year from the payment date', () => {
    const date = new Date(2026, 10, 22);
    expect(receiptPeriod(date, 'monthly').end).toEqual(new Date(2026, 11, 22));
    expect(receiptPeriod(date, 'yearly').end).toEqual(new Date(2027, 10, 22));
    expect(receiptPeriod(date, 'monthly').start).toBe(date);
  });
});

describe('subscriptionLabel', () => {
  it('lowercases the billing cycle and capitalises the sentence', () => {
    const es = (key: string, params?: Record<string, unknown>) =>
      key === 'RECEIPT_SUBSCRIPTION_BILLING' ? `Suscripción ${params?.['billing']}` : 'Mensual';
    const en = (key: string, params?: Record<string, unknown>) =>
      key === 'RECEIPT_SUBSCRIPTION_BILLING' ? `${params?.['billing']} subscription` : 'Monthly';
    expect(subscriptionLabel('monthly', es, 'es')).toBe('Suscripción mensual');
    expect(subscriptionLabel('monthly', en, 'en')).toBe('Monthly subscription');
  });
});
