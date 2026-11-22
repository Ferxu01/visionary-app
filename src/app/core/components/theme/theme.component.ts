import { Component, inject } from '@angular/core';
import { ThemeService } from '@core/services/theme.service';
import { SelectorComponent } from '../selector/selector.component';
import { isThemeScheme, THEME_SCHEME_OPTIONS } from './theme.model';

@Component({
  selector: 'app-theme',
  templateUrl: './theme.component.html',
  imports: [SelectorComponent],
})
export class ThemeComponent {
  private readonly _themeService = inject(ThemeService);

  protected readonly themes = THEME_SCHEME_OPTIONS;
  protected readonly scheme = this._themeService.scheme;

  protected onSchemeChange(scheme: unknown): void {
    if (isThemeScheme(scheme)) this._themeService.setScheme(scheme);
  }
}
