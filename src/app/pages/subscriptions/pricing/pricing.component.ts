import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { LanguageComponent } from '@core/components/language/language.component';
import type { LangCode } from '@core/components/language/language.model';
import { ThemeComponent } from '@core/components/theme/theme.component';
import type { BillingCycle, PlanPricing } from '@core/models/subscription.model';
import { LanguageService } from '@core/services/language.service';
import {
  BILLING_CYCLES,
  BILLING_LABEL_KEYS,
  formatPrice,
  getSubscriptionPlan,
  monthlyYearlyEquivalent,
  priceFor,
  SUBSCRIPTION_PLANS,
  TRIAL_DAYS,
  VISIONARY_CONTACT_EMAIL,
  yearlyMonthlyEquivalent,
  yearlySavingsPercent,
} from '@core/services/subscriptions/subscription-plans';
import { UserService } from '@core/services/users.service';
import { TranslocoPipe } from '@jsverse/transloco';
import { PRICING_FAQS } from './pricing-faqs';

interface PlanPriceView {
  readonly amount: string;
  readonly periodKey: string;
  /** Precio equivalente en la otra modalidad. */
  readonly equivalenceKey: string;
  readonly equivalence: string;
}

const PERIOD_KEYS: Record<BillingCycle, string> = {
  monthly: 'PER_MONTH',
  yearly: 'PER_YEAR',
};

function toPriceView(pricing: PlanPricing, cycle: BillingCycle, lang: LangCode): PlanPriceView {
  return cycle === 'monthly'
    ? {
        amount: formatPrice(priceFor(pricing, 'monthly'), lang),
        periodKey: PERIOD_KEYS.monthly,
        equivalenceKey: 'PRICE_EQUIVALENCE_MONTHLY',
        equivalence: formatPrice(monthlyYearlyEquivalent(pricing), lang),
      }
    : {
        amount: formatPrice(priceFor(pricing, 'yearly'), lang),
        periodKey: PERIOD_KEYS.yearly,
        equivalenceKey: 'PRICE_EQUIVALENCE_YEARLY',
        equivalence: formatPrice(yearlyMonthlyEquivalent(pricing), lang),
      };
}

/** Página de precios: periodicidad de facturación, planes y preguntas frecuentes. */
@Component({
  selector: 'app-pricing',
  templateUrl: './pricing.component.html',
  imports: [IconComponent, LanguageComponent, RouterLink, ThemeComponent, TranslocoPipe],
})
export class PricingComponent {
  private readonly languageService = inject(LanguageService);

  protected readonly user = inject(UserService).currentUser;
  protected readonly billingCycles = BILLING_CYCLES;
  protected readonly billingLabelKeys = BILLING_LABEL_KEYS;
  protected readonly trialDays = TRIAL_DAYS;
  protected readonly faqs = PRICING_FAQS;
  protected readonly contactHref = `mailto:${VISIONARY_CONTACT_EMAIL}`;

  protected readonly savingsPercent = (() => {
    const pricing = getSubscriptionPlan('individual').pricing;
    return pricing ? yearlySavingsPercent(pricing) : 0;
  })();

  protected readonly billing = signal<BillingCycle>('monthly');

  protected readonly plans = computed(() => {
    const cycle = this.billing();
    const lang = this.languageService.activeLang();
    return SUBSCRIPTION_PLANS.map((plan) => ({
      ...plan,
      price: plan.pricing ? toPriceView(plan.pricing, cycle, lang) : null,
    }));
  });

  protected onBillingChange(cycle: BillingCycle): void {
    this.billing.set(cycle);
  }
}
