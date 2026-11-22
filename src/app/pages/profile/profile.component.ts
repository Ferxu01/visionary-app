import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { TranslocoPipe } from '@jsverse/transloco';
import { SETTINGS_SECTIONS } from './profile-sections';

/** Página de ajustes del perfil: menú de apartados a la izquierda y el apartado elegido a la derecha. */
@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  imports: [IconComponent, RouterLink, RouterLinkActive, RouterOutlet, TranslocoPipe],
})
export class ProfileComponent {
  protected readonly sections = SETTINGS_SECTIONS;
}
