import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { NoticeComponent } from '@core/components/notice/notice.component';
import { LanguageService } from '@core/services/language.service';
import {
  formatPrice,
  planForRole,
  ROLE_LABEL_KEYS,
  SUBSCRIPTION_PLANS,
} from '@core/services/subscriptions/subscription-plans';
import { UserService } from '@core/services/users.service';
import { TranslocoPipe } from '@jsverse/transloco';

/** Planes disponibles y el que corresponde al usuario según su rol (solo lectura). */
@Component({
  selector: 'app-subscription-settings',
  templateUrl: './subscription-settings.component.html',
  imports: [IconComponent, NoticeComponent, RouterLink, TranslocoPipe],
})
export class SubscriptionSettingsComponent {
  private readonly userService = inject(UserService);
  private readonly languageService = inject(LanguageService);

  private readonly role = computed(() => this.userService.currentUser().rol);

  protected readonly roleLabelKey = computed(() => ROLE_LABEL_KEYS[this.role()]);

  protected readonly plans = computed(() => {
    const currentPlanId = planForRole(this.role());
    const lang = this.languageService.activeLang();
    return SUBSCRIPTION_PLANS.map((plan) => ({
      ...plan,
      price: plan.pricing ? formatPrice(plan.pricing.monthly, lang) : null,
      isCurrent: plan.id === currentPlanId,
    }));
  });
}
