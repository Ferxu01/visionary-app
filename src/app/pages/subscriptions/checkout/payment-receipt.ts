import type { LangCode } from '@core/components/language/language.model';
import type { PaymentMethod, PaymentReceipt } from '@core/models/payment.model';
import type { BillingCycle } from '@core/models/subscription.model';
import {
  BILLING_LABEL_KEYS,
  formatPrice,
  getSubscriptionPlan,
  VISIONARY_CONTACT_EMAIL,
} from '@core/services/subscriptions/subscription-plans';
import type { jsPDF } from 'jspdf';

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

/** Filas del recibo ya traducidas (lo que se muestra en pantalla). */
export function buildReceiptLines(
  receipt: PaymentReceipt,
  t: Translate,
  lang: LangCode,
): ReceiptLine[] {
  const plan = getSubscriptionPlan(receipt.planId);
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
    { label: t('RECEIPT_PAYMENT_METHOD'), value: paymentMethodLabel(receipt, t) },
    ...reference,
    { label: t('RECEIPT_AMOUNT'), value: formatPrice(receipt.amountEur, lang) },
  ];
}

function paymentMethodLabel(receipt: PaymentReceipt, t: Translate): string {
  const method = t(PAYMENT_METHOD_LABEL_KEYS[receipt.method]);
  return receipt.cardLast4 ? `${method} •••• ${receipt.cardLast4}` : method;
}

/** Periodo que cubre el pago: desde la fecha del recibo hasta un mes o un año después. */
export function receiptPeriod(date: Date, billing: BillingCycle): { start: Date; end: Date } {
  const end = new Date(date);
  end.setDate(1);
  end.setMonth(end.getMonth() + (billing === 'monthly' ? 1 : 12));
  // Si el mes de destino no tiene ese día (31 de enero), se usa su último día.
  const lastDay = new Date(end.getFullYear(), end.getMonth() + 1, 0).getDate();
  end.setDate(Math.min(date.getDate(), lastDay));
  return { start: date, end };
}

/** «Suscripción mensual» / «Monthly subscription», esté donde esté la periodicidad en la frase. */
export function subscriptionLabel(billing: BillingCycle, t: Translate, lang: LangCode): string {
  const label = t('RECEIPT_SUBSCRIPTION_BILLING', {
    billing: t(BILLING_LABEL_KEYS[billing]).toLocaleLowerCase(lang),
  });
  return label.charAt(0).toLocaleUpperCase(lang) + label.slice(1);
}

/** Las fuentes estándar de jsPDF no tienen los espacios finos de `Intl` ni «•». */
function toPdfText(text: string): string {
  return text.replace(/[\u00a0\u202f]/g, ' ').replace(/\u2022/g, '*');
}

type Rgb = readonly [number, number, number];

/** Paleta del recibo: el morado característico de Visionary (#9333ea) y los grises del tema claro. */
const COLORS = {
  brand: [147, 51, 234],
  brandStrong: [126, 34, 206],
  brandSoft: [250, 245, 255],
  onBrand: [255, 255, 255],
  onBrandMuted: [233, 213, 255],
  text: [17, 24, 39],
  muted: [107, 114, 128],
  border: [229, 231, 235],
  surface: [249, 250, 251],
  success: [21, 128, 61],
  successSoft: [220, 252, 231],
  warning: [146, 64, 14],
  warningSoft: [254, 243, 199],
  warningBorder: [252, 211, 77],
} satisfies Record<string, Rgb>;

const LOGO_URL = 'assets/images/logo/logo.svg';

/** Rasteriza el logo (SVG blanco) a PNG para jsPDF. Si falla, el recibo se genera sin logo. */
async function loadLogoPng(): Promise<string | null> {
  try {
    const response = await fetch(LOGO_URL);
    if (!response.ok) return null;
    const image = new Image();
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(await response.text())}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

/** Genera y descarga el recibo en PDF (A4). jsPDF se carga solo cuando se pide el recibo. */
export async function downloadReceiptPdf(
  receipt: PaymentReceipt,
  t: Translate,
  lang: LangCode,
): Promise<void> {
  const [{ jsPDF }, logo] = await Promise.all([import('jspdf'), loadLogoPng()]);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pdf = new ReceiptPdf(doc);
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 18;
  const right = pageWidth - margin;
  const plan = getSubscriptionPlan(receipt.planId);
  const amount = formatPrice(receipt.amountEur, lang);
  const shortDate = new Intl.DateTimeFormat(lang, { dateStyle: 'medium' });
  const longDate = new Intl.DateTimeFormat(lang, { dateStyle: 'long' });

  doc.setProperties({
    title: `${t('RECEIPT_TITLE')} ${receipt.number}`,
    subject: `${t(plan.nameKey)} · ${t(BILLING_LABEL_KEYS[receipt.billing])}`,
    author: 'Visionary',
    creator: 'Visionary',
  });

  // Cabecera: banda de marca con logo, título y número de recibo.
  pdf.fill(COLORS.brand);
  doc.rect(0, 0, pageWidth, 42, 'F');
  if (logo) doc.addImage(logo, 'PNG', margin - 2, 9, 24, 24);
  pdf.text('Visionary', logo ? margin + 24 : margin, 24.5, {
    size: 20,
    bold: true,
    color: COLORS.onBrand,
  });
  pdf.text(t('RECEIPT_TITLE').toLocaleUpperCase(lang), right, 20, {
    size: 18,
    bold: true,
    color: COLORS.onBrand,
    align: 'right',
    charSpace: 0.6,
  });
  pdf.text(receipt.number, right, 27.5, {
    size: 10,
    color: COLORS.onBrandMuted,
    align: 'right',
  });

  // Datos generales: fecha, número y estado.
  let y = 56;
  const columns = [margin, margin + 62, margin + 124];
  pdf.label(t('RECEIPT_ISSUED_ON'), columns[0], y);
  pdf.text(longDate.format(receipt.date), columns[0], y + 6, { size: 10.5 });
  pdf.label(t('RECEIPT_NUMBER'), columns[1], y);
  pdf.text(receipt.number, columns[1], y + 6, { size: 10.5 });
  pdf.label(t('RECEIPT_STATUS'), columns[2], y);
  pdf.badge(t('RECEIPT_STATUS_PAID').toLocaleUpperCase(lang), columns[2], y + 2);

  y += 16;
  pdf.rule(margin, right, y);

  // Cliente y pago.
  y += 12;
  const half = margin + (right - margin) / 2 + 4;
  pdf.label(t('RECEIPT_BILLED_TO'), margin, y);
  pdf.text(receipt.customerName, margin, y + 7, { size: 11, bold: true });
  pdf.text(receipt.customerEmail, margin, y + 12.5, { size: 10, color: COLORS.muted });

  pdf.label(t('RECEIPT_PAYMENT_DETAILS'), half, y);
  const method = t(PAYMENT_METHOD_LABEL_KEYS[receipt.method]);
  const methodLabel = receipt.cardLast4
    ? t('RECEIPT_CARD_ENDING', { method, last4: receipt.cardLast4 })
    : method;
  pdf.text(methodLabel, half, y + 7, { size: 11, bold: true });
  if (receipt.gatewayReference) {
    pdf.text(`${t('RECEIPT_GATEWAY_REFERENCE')}: ${receipt.gatewayReference}`, half, y + 12.5, {
      size: 9,
      color: COLORS.muted,
      maxWidth: right - half,
    });
  }

  // Conceptos.
  y += 28;
  const periodX = margin + 96;
  pdf.fill(COLORS.surface);
  pdf.stroke(COLORS.border);
  doc.setLineWidth(0.3);
  doc.rect(margin, y, right - margin, 9, 'FD');
  pdf.label(t('RECEIPT_DESCRIPTION'), margin + 4, y + 5.9);
  pdf.label(t('RECEIPT_PERIOD'), periodX, y + 5.9);
  pdf.label(t('RECEIPT_AMOUNT'), right - 4, y + 5.9, 'right');

  y += 17;
  const period = receiptPeriod(receipt.date, receipt.billing);
  pdf.text(t(plan.nameKey), margin + 4, y, { size: 11, bold: true });
  pdf.text(subscriptionLabel(receipt.billing, t, lang), margin + 4, y + 5.5, {
    size: 9.5,
    color: COLORS.muted,
  });
  pdf.text(`${shortDate.format(period.start)} – ${shortDate.format(period.end)}`, periodX, y, {
    size: 10,
  });
  pdf.text(amount, right - 4, y, { size: 11, align: 'right' });

  y += 12;
  pdf.rule(margin, right, y);

  // Totales.
  const totalsX = periodX;
  y += 9;
  pdf.text(t('RECEIPT_SUBTOTAL'), totalsX + 4, y, { size: 10, color: COLORS.muted });
  pdf.text(amount, right - 4, y, { size: 10, align: 'right' });

  y += 5;
  pdf.fill(COLORS.brandSoft);
  doc.roundedRect(totalsX, y, right - totalsX, 14, 2, 2, 'F');
  pdf.text(t('RECEIPT_TOTAL'), totalsX + 4, y + 9, { size: 11, bold: true });
  pdf.text(amount, right - 4, y + 9.4, {
    size: 15,
    bold: true,
    color: COLORS.brandStrong,
    align: 'right',
  });

  // Agradecimiento y aviso de modo de prueba.
  y += 30;
  pdf.text(t('RECEIPT_THANKS'), margin, y, { size: 11, bold: true });
  pdf.text(t('RECEIPT_CONTACT', { email: VISIONARY_CONTACT_EMAIL }), margin, y + 6, {
    size: 9.5,
    color: COLORS.muted,
  });

  y += 16;
  doc.setFontSize(9);
  const notice = doc.splitTextToSize(
    toPdfText(t('RECEIPT_TEST_MODE_FOOTER')),
    right - margin - 12,
  ) as string[];
  pdf.fill(COLORS.warningSoft);
  pdf.stroke(COLORS.warningBorder);
  doc.roundedRect(margin, y, right - margin, 7 + notice.length * 4, 2, 2, 'FD');
  pdf.text(notice, margin + 6, y + 6.2, { size: 9, color: COLORS.warning });

  // Pie de página.
  const footerY = pageHeight - 14;
  pdf.rule(margin, right, footerY - 5);
  pdf.text(`Visionary · ${VISIONARY_CONTACT_EMAIL}`, margin, footerY, {
    size: 8,
    color: COLORS.muted,
  });
  pdf.text(t('RECEIPT_PAGE', { page: 1, total: 1 }), right, footerY, {
    size: 8,
    color: COLORS.muted,
    align: 'right',
  });

  doc.save(`${t('RECEIPT_FILE_NAME')}-${receipt.number}.pdf`);
}

interface TextOptions {
  readonly size?: number;
  readonly bold?: boolean;
  readonly color?: Rgb;
  readonly align?: 'left' | 'right';
  readonly charSpace?: number;
  readonly maxWidth?: number;
}

/** Atajos de dibujo sobre jsPDF para que la maqueta del recibo se lea de un vistazo. */
class ReceiptPdf {
  constructor(private readonly doc: jsPDF) {}

  text(value: string | string[], x: number, y: number, options: TextOptions = {}): void {
    const { size = 10, bold = false, color = COLORS.text, align = 'left' } = options;
    this.doc.setFont('helvetica', bold ? 'bold' : 'normal');
    this.doc.setFontSize(size);
    this.doc.setTextColor(...color);
    const text = Array.isArray(value) ? value.map(toPdfText) : toPdfText(value);
    const { charSpace, maxWidth } = options;
    if (charSpace && align === 'right' && typeof text === 'string') {
      // jsPDF no suma el `charSpace` al alinear a la derecha: se calcula el ancho a mano.
      const width = this.doc.getTextWidth(text) + charSpace * (text.length - 1);
      this.doc.text(text, x - width, y, { charSpace });
      return;
    }
    this.doc.text(text, x, y, { align, charSpace, maxWidth });
  }

  /** Etiqueta de sección: mayúsculas pequeñas en gris. */
  label(value: string, x: number, y: number, align: 'left' | 'right' = 'left'): void {
    this.text(value.toLocaleUpperCase(), x, y, {
      size: 7.5,
      bold: true,
      color: COLORS.muted,
      align,
      charSpace: 0.3,
    });
  }

  /** Píldora de estado («PAGADO»). */
  badge(value: string, x: number, y: number): void {
    this.doc.setFont('helvetica', 'bold');
    this.doc.setFontSize(8);
    const width = this.doc.getTextWidth(value) + 8;
    this.fill(COLORS.successSoft);
    this.doc.roundedRect(x, y, width, 6, 3, 3, 'F');
    this.text(value, x + 4, y + 4.2, { size: 8, bold: true, color: COLORS.success });
  }

  rule(from: number, to: number, y: number): void {
    this.stroke(COLORS.border);
    this.doc.setLineWidth(0.3);
    this.doc.line(from, y, to, y);
  }

  fill(color: Rgb): void {
    this.doc.setFillColor(...color);
  }

  stroke(color: Rgb): void {
    this.doc.setDrawColor(...color);
  }
}
