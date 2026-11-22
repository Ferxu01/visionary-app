import { DOCUMENT } from '@angular/common';
import { computed, effect, inject, Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { defaultLang, isLangCode, type LangCode } from '@core/components/language/language.model';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';

export const LANG_STORAGE_KEY = 'lang';

/**
 * Envoltorio de Transloco para el idioma activo: persiste la elección del usuario
 * en `localStorage` y refleja el idioma en `<html lang>`.
 */
@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly _transloco = inject(TranslocoService);
  private readonly _document = inject(DOCUMENT);

  private readonly _rawLang = toSignal(this._transloco.langChanges$, {
    initialValue: this._transloco.getActiveLang(),
  });

  readonly activeLang = computed<LangCode>(() => {
    const lang = this._rawLang();
    return isLangCode(lang) ? lang : defaultLang;
  });

  constructor() {
    effect(() => {
      this._document.documentElement.lang = this.activeLang();
    });
  }

  /** Fija el idioma inicial (guardado → navegador → por defecto) y precarga sus traducciones. */
  init(): Promise<unknown> {
    const lang = this.readStoredLang() ?? this.browserLang() ?? defaultLang;
    this._transloco.setActiveLang(lang);
    return firstValueFrom(this._transloco.load(lang));
  }

  /** Cambia el idioma y guarda la elección del usuario. */
  setLang(lang: LangCode): void {
    this._transloco.setActiveLang(lang);
    this.writeStoredLang(lang);
  }

  private browserLang(): LangCode | null {
    const lang = this._document.defaultView?.navigator.language?.slice(0, 2);
    return isLangCode(lang) ? lang : null;
  }

  private readStoredLang(): LangCode | null {
    try {
      const stored = this._document.defaultView?.localStorage.getItem(LANG_STORAGE_KEY);
      return isLangCode(stored) ? stored : null;
    } catch {
      return null;
    }
  }

  private writeStoredLang(lang: LangCode): void {
    try {
      this._document.defaultView?.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Almacenamiento no disponible: se ignora.
    }
  }
}
