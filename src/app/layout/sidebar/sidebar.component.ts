import { Component, computed, inject, input } from '@angular/core';
import { IconComponent } from '@core/components/icon/icon.component';
import { UserService } from '@core/services/users.service';
import { DemoUserSwitcherComponent } from '../demo-user-switcher/demo-user-switcher.component';
import { NavigationComponent } from '../navigation/navigation.component';

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  imports: [IconComponent, NavigationComponent, DemoUserSwitcherComponent],
})
export class SidebarComponent {
  private readonly userService = inject(UserService);

  isDrawerOpen = input.required<boolean>();
  isMobile = input(false);

  protected readonly user = computed(() => this.userService.currentUser());
}
