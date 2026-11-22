# Convenciones de código

## Idioma

Los comentarios y algunos campos de los modelos están en castellano (p. ej. `desde`, `registropp`). Respeta los nombres que ya existen; no los traduzcas.

## Importaciones

Para importar desde core usa el alias `@core/*` (→ `src/app/core/*`), no rutas relativas.

## Selectores

ESLint exige el prefijo `app`: kebab-case en componentes (`app-theme`) y camelCase en directivas de atributo (`[appFeatureFlag]`).

## i18n (Transloco)

- Idiomas: `es` y `en`, en `public/i18n/{lang}.json`. Se cargan por HTTP.
- Las plantillas usan `TranslocoPipe`.
- Cada clave nueva se añade a **los dos** archivos.

## Formularios con cambios sin guardar

El componente implementa `ConfirmsLeave` y la ruta declara `canDeactivate: [confirmLeaveGuard]` (`core/guards/can-deactivate.guard.ts`). `canLeave()` devuelve `true` si no hay nada pendiente o la promesa de `ModalComponent.ask()`.

## Componentes compartidos

Antes de crear un componente nuevo, mira `core/components/`: table, paginator, modal, stepper, dropdown, selector, searchbar, icon, link, language, theme, etc. Sus estilos están en `src/styles/components/` (ver [styles.md](styles.md)).

## Iconos

SVG en `public/assets/icons/`. Se muestran con el componente `icon` de `core/components/icon/`.
