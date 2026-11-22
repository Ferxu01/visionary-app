## Convenciones de Internacionalización

- Cada clave de traducción nueva o modificada debe mantenerse sincronizada tanto en `public/i18n/es.json` como en `public/i18n/en.json`.
- El idioma activo lo gestiona `LanguageService` (`core/services/language.service.ts`) sobre Transloco. Al arrancar (`provideAppInitializer`) aplica el idioma guardado en `localStorage` (`lang`), si no el del navegador y si no `es`, y precarga sus traducciones. La elección del usuario se guarda al cambiarla y el idioma se refleja en `<html lang>`.
- Los idiomas soportados se declaran en `core/components/language/language.model.ts`; usa `isLangCode()` para validar valores externos.
