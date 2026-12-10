import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { PermissionService } from '@core/services/roles/permission.service';
import type { Permission } from '@core/services/roles/role-policies';
import { TranslocoPipe } from '@jsverse/transloco';

interface NavigationItem {
  id: string;
  title: string;
  icon: string;
  link: string;
  permission?: Permission;
}

@Component({
  selector: 'app-navigation',
  templateUrl: './navigation.component.html',
  imports: [RouterLink, RouterLinkActive, TranslocoPipe, IconComponent],
})
export class NavigationComponent {
  private readonly permissionService = inject(PermissionService);

  private readonly allItems: NavigationItem[] = [
    {
      id: 'inicio',
      title: 'MODEL_3D',
      icon: 'eye',
      link: '/model3d',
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
      permission: 'groups:view',
    },
    {
      id: 'tests',
      title: 'TESTS',
      icon: 'tests',
      link: '/tests',
      permission: 'tests:take',
    },
  ];

  // Solo se muestran los enlaces permitidos para el usuario actual
  protected readonly items = computed(() =>
    this.allItems.filter((item) => !item.permission || this.permissionService.can(item.permission)),
  );
}
