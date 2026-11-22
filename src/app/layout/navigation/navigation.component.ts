import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { Role } from '@core/models/role.model';
import { UserService } from '@core/services/users.service';
import { TranslocoPipe } from '@jsverse/transloco';

interface NavigationItem {
  id: string;
  title: string;
  icon: string;
  link: string;
  roles?: Role[];
}

@Component({
  selector: 'app-navigation',
  templateUrl: './navigation.component.html',
  imports: [RouterLink, RouterLinkActive, TranslocoPipe, IconComponent],
})
export class NavigationComponent {
  private readonly userService = inject(UserService);

  private readonly allItems: NavigationItem[] = [
    {
      id: 'inicio',
      title: 'MODEL_3D',
      icon: 'eye',
      link: '/model3d',
    },
    {
      id: 'admin',
      title: 'ADMIN',
      icon: 'chart-bar',
      link: '/admin',
      roles: ['Admin'],
    },
    {
      id: 'perfil',
      title: 'PROFILE',
      icon: 'user',
      link: '/profile',
    },
    {
      id: 'grupos',
      title: 'GROUPS',
      icon: 'user-group',
      link: '/groups',
      roles: ['Admin', 'Teacher', 'Student'],
    },
    {
      id: 'tests',
      title: 'TESTS',
      icon: 'tests',
      link: '/tests',
    },
  ];

  // Solo se muestran los enlaces permitidos para el rol del usuario actual
  protected readonly items = computed(() => {
    const role = this.userService.currentUser().rol;
    return this.allItems.filter((item) => !item.roles || item.roles.includes(role));
  });
}
