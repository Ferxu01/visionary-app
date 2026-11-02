import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { TranslocoPipe } from '@jsverse/transloco';

interface NavigationItem {
  id: string;
  title: string;
  icon: string;
  link: string;
}

@Component({
  selector: 'app-navigation',
  templateUrl: './navigation.component.html',
  imports: [RouterLink, TranslocoPipe, IconComponent],
})
export class NavigationComponent {
  protected readonly items: NavigationItem[] = [
    {
      id: 'inicio',
      title: 'MODEL_3D',
      icon: 'eye',
      link: '/modelo',
    },
    {
      id: 'admin',
      title: 'ADMIN',
      icon: 'chart-bar',
      link: '/admin',
    },
    {
      id: 'perfil',
      title: 'PROFILE',
      icon: 'user',
      link: '/perfil',
    },
    {
      id: 'grupos',
      title: 'GROUPS',
      icon: 'user-group',
      link: '/groups',
    },
    {
      id: 'tests',
      title: 'TESTS',
      icon: 'tests',
      link: '/tests',
    },
  ];
}
