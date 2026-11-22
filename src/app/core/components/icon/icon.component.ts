import { Component, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { IconService } from '@core/services/icon.service';

/**
 * Icono SVG inline. El SVG usa `currentColor`, por lo que toma el `color`
 * del contenedor (o de una clase aplicada al propio `<app-icon>`).
 */
@Component({
  selector: 'app-icon',
  templateUrl: './icon.component.html',
  host: {
    class: 'icon',
    'aria-hidden': 'true',
    '[attr.data-icon]': 'name()',
  },
})
export class IconComponent {
  private readonly icons = inject(IconService);

  name = input.required<string>();

  protected readonly svg = rxResource({
    params: () => this.name(),
    stream: ({ params }) => this.icons.get(params),
  });
}
