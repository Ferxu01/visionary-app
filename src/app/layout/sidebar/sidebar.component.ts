import { Component, computed, inject, input } from '@angular/core';
import { IconComponent } from '@core/components/icon/icon.component';
import { UserService } from '@core/services/users.service';
import { NavigationComponent } from '../navigation/navigation.component';

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  imports: [IconComponent, NavigationComponent],
})
export class SidebarComponent {
  private readonly userService = inject(UserService);

  isDrawerOpen = input.required<boolean>();
  isMobile = input(false);

  protected readonly user = computed(() => this.userService.currentUser());
}
