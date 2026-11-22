import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { LanguageComponent } from '@core/components/language/language.component';
import { ThemeComponent } from '@core/components/theme/theme.component';
import { TranslocoPipe } from '@jsverse/transloco';
import { filter, map } from 'rxjs';
import { SidebarComponent } from './sidebar/sidebar.component';

/** Por debajo del breakpoint `md` (768px) la barra lateral pasa a ser un panel superpuesto. */
const MOBILE_QUERY = '(max-width: 767.98px)';

@Component({
  selector: 'app-layout',
  templateUrl: './layout.component.html',
  imports: [
    RouterOutlet,
    TranslocoPipe,
    IconComponent,
    SidebarComponent,
    LanguageComponent,
    ThemeComponent,
  ],
  host: { '(document:keydown.escape)': 'onEscape()' },
})
export class LayoutComponent {
  private readonly router = inject(Router);

  protected readonly isMobile = toSignal(
    inject(BreakpointObserver)
      .observe(MOBILE_QUERY)
      .pipe(map((state) => state.matches)),
    { initialValue: window.matchMedia(MOBILE_QUERY).matches },
  );

  // Abierta en escritorio y cerrada en móvil; se reinicia al cruzar el breakpoint.
  protected readonly isDrawerOpen = linkedSignal(() => !this.isMobile());
  protected readonly isOverlayOpen = computed(() => this.isMobile() && this.isDrawerOpen());
  protected readonly currentUrl = signal('');
  protected readonly currentYear = computed(() => new Date().getFullYear());
  protected readonly isFullscreenMode = signal(false);

  protected readonly showToolbar = signal(true);

  protected readonly showSidebar = computed(() => {
    const url = this.currentUrl();

    // Rutas sin sidebar
    const hiddenRoutes = [
      '/sign-in',
      '/sign-up',
      '/forgot-password',
      '/reset-password',
      '/autenticar',
    ];

    return !hiddenRoutes.some((route) => url.startsWith(route));
  });

  constructor() {
    // En móvil, el panel se cierra al navegar para mostrar la página elegida.
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        filter(() => this.isMobile()),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.closeDrawer());
  }

  protected closeDrawer(): void {
    this.isDrawerOpen.set(false);
  }

  protected onEscape(): void {
    if (this.isOverlayOpen()) this.closeDrawer();
  }

  protected toggleDrawer(): void {
    this.isDrawerOpen.update((prev) => !prev);
  }

  protected toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      this.isFullscreenMode.set(true);
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
      this.isFullscreenMode.set(false);
    }
  }
}
