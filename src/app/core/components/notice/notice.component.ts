import { booleanAttribute, Component, computed, input, output } from '@angular/core';
import { IconComponent } from '@core/components/icon/icon.component';
import { TranslocoPipe } from '@jsverse/transloco';

export type NoticeTone = 'info' | 'success' | 'error';

const NOTICE_ICONS: Record<NoticeTone, string> = {
  info: 'info',
  success: 'check',
  error: 'warning',
};

/**
 * Aviso en línea (información, éxito o error). Los errores se anuncian con `role="alert"`
 * y el resto con `role="status"`. Si es descartable muestra un botón para cerrarlo.
 */
@Component({
  selector: 'app-notice',
  templateUrl: './notice.component.html',
  imports: [IconComponent, TranslocoPipe],
})
export class NoticeComponent {
  tone = input<NoticeTone>('info');
  dismissible = input(false, { transform: booleanAttribute });

  dismissed = output<void>();

  protected readonly icon = computed(() => NOTICE_ICONS[this.tone()]);
  protected readonly role = computed(() => (this.tone() === 'error' ? 'alert' : 'status'));

  protected onDismiss(): void {
    this.dismissed.emit();
  }
}
