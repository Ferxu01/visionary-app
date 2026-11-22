import { Component, inject } from '@angular/core';
import { LanguageService } from '@core/services/language.service';
import { SelectorComponent } from '../selector/selector.component';
import { AVAILABLE_LANGUAGES, isLangCode } from './language.model';

@Component({
  selector: 'app-language',
  templateUrl: './language.component.html',
  imports: [SelectorComponent],
})
export class LanguageComponent {
  private readonly _languageService = inject(LanguageService);

  protected readonly availableLangs = AVAILABLE_LANGUAGES;
  protected readonly selectedLang = this._languageService.activeLang;

  protected onLangChange(lang: unknown): void {
    if (isLangCode(lang)) this._languageService.setLang(lang);
  }
}
