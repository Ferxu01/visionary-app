import type { LangCode } from '@core/components/language/language.model';
import type { PaymentMethod, PaymentReceipt } from '@core/models/payment.model';
import {
  BILLING_LABEL_KEYS,
  formatPrice,
  getSubscriptionPlan,
} from '@core/services/subscriptions/subscription-plans';

type Translate = (key: string, params?: Record<string, unknown>) => string;

export const PAYMENT_METHOD_LABEL_KEYS: Record<PaymentMethod, string> = {
  card: 'PAYMENT_METHOD_CARD',
  paypal: 'PAYMENT_METHOD_PAYPAL',
  'apple-pay': 'PAYMENT_METHOD_APPLE_PAY',
  'google-pay': 'PAYMENT_METHOD_GOOGLE_PAY',
};

export interface ReceiptLine {
  readonly label: string;
  readonly value: string;
}

export function formatReceiptDate(date: Date, lang: LangCode): string {
  return new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeStyle: 'short' }).format(date);
}

/** Filas del recibo ya traducidas (lo que se muestra en pantalla y en el PDF). */
export function buildReceiptLines(
  receipt: PaymentReceipt,
  t: Translate,
  lang: LangCode,
): ReceiptLine[] {
  const plan = getSubscriptionPlan(receipt.planId);
  const method = t(PAYMENT_METHOD_LABEL_KEYS[receipt.method]);
  const reference: ReceiptLine[] = receipt.gatewayReference
    ? [{ label: t('RECEIPT_GATEWAY_REFERENCE'), value: receipt.gatewayReference }]
    : [];
  return [
    { label: t('RECEIPT_NUMBER'), value: receipt.number },
    { label: t('RECEIPT_DATE'), value: formatReceiptDate(receipt.date, lang) },
    { label: t('RECEIPT_CUSTOMER'), value: `${receipt.customerName} (${receipt.customerEmail})` },
    {
      label: t('RECEIPT_SUBSCRIPTION'),
      value: `${t(plan.nameKey)} · ${t(BILLING_LABEL_KEYS[receipt.billing])}`,
    },
    {
      label: t('RECEIPT_PAYMENT_METHOD'),
      value: receipt.cardLast4 ? `${method} •••• ${receipt.cardLast4}` : method,
    },
    ...reference,
    { label: t('RECEIPT_AMOUNT'), value: formatPrice(receipt.amountEur, lang) },
  ];
}

/** Las fuentes estándar de jsPDF no tienen los espacios finos de `Intl` ni «•». */
function toPdfText(text: string): string {
  return text.replace(/[\u00a0\u202f]/g, ' ').replace(/\u2022/g, '*');
}

/** Genera y descarga el recibo en PDF. jsPDF se carga solo cuando se pide el recibo. */
export async function downloadReceiptPdf(
  receipt: PaymentReceipt,
  t: Translate,
  lang: LangCode,
): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF();
  const margin = 20;
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 28;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(37, 99, 235);
  doc.text('Visionary', margin, y);

  doc.setFontSize(14);
  doc.setTextColor(17, 24, 39);
  doc.text(toPdfText(t('RECEIPT_TITLE')), pageWidth - margin, y, { align: 'right' });

  y += 8;
  doc.setDrawColor(229, 231, 235);
  doc.line(margin, y, pageWidth - margin, y);
  y += 14;

  doc.setFontSize(11);
  for (const line of buildReceiptLines(receipt, t, lang)) {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(75, 85, 99);
    doc.text(toPdfText(line.label), margin, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(17, 24, 39);
    doc.text(toPdfText(line.value), margin + 55, y);
    y += 10;
  }

  y += 4;
  doc.line(margin, y, pageWidth - margin, y);
  y += 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(toPdfText(t('RECEIPT_TOTAL')), margin, y);
  doc.text(toPdfText(formatPrice(receipt.amountEur, lang)), pageWidth - margin, y, {
    align: 'right',
  });

  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(107, 114, 128);
  const footer = doc.splitTextToSize(
    toPdfText(t('RECEIPT_TEST_MODE_FOOTER')),
    pageWidth - 2 * margin,
  );
  doc.text(footer, margin, y);

  doc.save(`${t('RECEIPT_FILE_NAME')}-${receipt.number}.pdf`);
}
