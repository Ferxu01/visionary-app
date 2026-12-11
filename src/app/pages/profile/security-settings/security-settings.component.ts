import { Component } from '@angular/core';
import { NoticeComponent } from '@core/components/notice/notice.component';
import { TranslocoPipe } from '@jsverse/transloco';

/** Sin autenticación no hay contraseña que cambiar: el apartado solo lo explica. */
@Component({
  selector: 'app-security-settings',
  templateUrl: './security-settings.component.html',
  imports: [NoticeComponent, TranslocoPipe],
})
export class SecuritySettingsComponent {}
