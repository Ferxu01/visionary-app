import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { map, Observable, shareReplay } from 'rxjs';

export const ICONS_PATH = 'assets/icons';

/**
 * Carga los SVG de `public/assets/icons` como texto para insertarlos inline,
 * de modo que hereden `currentColor` y se adapten al tema. Cada icono se
 * descarga una sola vez y se comparte entre todas sus instancias.
 */
@Injectable({ providedIn: 'root' })
export class IconService {
  private readonly http = inject(HttpClient);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly cache = new Map<string, Observable<SafeHtml>>();

  get(name: string): Observable<SafeHtml> {
    let icon$ = this.cache.get(name);
    if (!icon$) {
      icon$ = this.http.get(`${ICONS_PATH}/${name}.svg`, { responseType: 'text' }).pipe(
        // Los SVG son assets propios de la app, no contenido de usuario.
        map((svg) => this.sanitizer.bypassSecurityTrustHtml(svg)),
        shareReplay(1),
      );
      this.cache.set(name, icon$);
    }
    return icon$;
  }
}
