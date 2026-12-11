import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { DEMO_MODE, DEMO_USER_IDS } from '@core/services/demo/demo-mode';
import { ROLE_LABEL_KEYS } from '@core/services/subscriptions/subscription-plans';
import { UserService } from '@core/services/users.service';
import { TranslocoPipe } from '@jsverse/transloco';

/** Página a la que se vuelve al cambiar de usuario: la ven todos los roles. */
const HOME_URL = '/model3d';

/** Selector «Ver como» para alternar de usuario en el modo DEMO. */
@Component({
  selector: 'app-demo-user-switcher',
  templateUrl: './demo-user-switcher.component.html',
  imports: [TranslocoPipe],
})
export class DemoUserSwitcherComponent {
  private readonly router = inject(Router);
  private readonly userService = inject(UserService);

  protected readonly demoMode = inject(DEMO_MODE);
  protected readonly roleLabelKeys = ROLE_LABEL_KEYS;
  protected readonly currentUser = this.userService.currentUser;
  protected readonly users = DEMO_USER_IDS.flatMap((id) => this.userService.getUser(id) ?? []);

  protected async onUserChange(select: HTMLSelectElement): Promise<void> {
    // Se sale antes de cambiar: los guards solo se evalúan al navegar. Si ya se está en el
    // destino no se navega, porque el router ignora la navegación y devuelve `false`.
    if (this.router.url !== HOME_URL && !(await this.router.navigateByUrl(HOME_URL))) {
      select.value = this.currentUser().id;
      return;
    }
    this.userService.switchDemoUser(select.value);
  }
}
