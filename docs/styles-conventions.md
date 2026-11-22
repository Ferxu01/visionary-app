## Convenciones de Estilo

Todos los estilos son globales y viven en parciales SCSS de `src/styles/`, cargados desde `src/styles.scss`. Al crear un parcial nuevo, añádelo con `@use` en `styles.scss` dentro de la sección que le corresponda.

## Capas

| Carpeta       | Uso                                                        | Nombre de archivo          |
| ------------- | ---------------------------------------------------------- | -------------------------- |
| `abstracts/`  | Variables, mixins y keyframes. No generan CSS por sí solos | `_variables.scss`, …       |
| `base/`       | Reset y estilos globales de elementos HTML                 | `_reset.scss`              |
| `layout/`     | Estructura de la app (layout, navegación, sidebar)         | `_<nombre>.scss`           |
| `components/` | Un parcial por componente reutilizable o del visor         | `_<nombre>.component.scss` |
| `pages/`      | Estilos propios de una página                              | `_<nombre>.scss`           |

Los parciales que necesiten tokens importan las abstracciones así:

```scss
@use '../abstracts' as *;
```

## Nomenclatura: BEM

Bloque con el nombre del componente, elementos con `__` y modificadores con `--`, anidados con `&`:

```scss
.table {
  &__wrapper { … }
  &__row { … }
  &__button {
    &--close:hover { … }
  }
}
```

Como el CSS es global, el nombre del bloque es lo único que evita colisiones entre componentes: debe ser único.

## Tokens (`abstracts/_variables.scss`)

Usa los tokens en lugar de valores sueltos:

- **Tipografía:** `$font-family-sans`, `$font-family-code`; tamaños `$font-size-100` (12px) … `$font-size-700` (40px); pesos `$font-weight-light` … `$font-weight-bold`; `$line-height-tight | base | loose`.
- **Espaciado** (escala de 8px): `$space-xs` (4px), `sm` (8), `md` (16), `lg` (24), `xl` (32), `xxl` (48).
- **Bordes y sombras:** `$radius-sm | md | lg | full`, `$shadow-sm | md | lg`.
- **Breakpoints:** mapa `$breakpoints` (`sm` 640, `md` 768, `lg` 1024, `xl` 1280).

Los tokens de color son propiedades CSS definidas en `base/_theme.scss` (ver _Tema claro/oscuro_).

## Mixins y animaciones (`abstracts/_keyframes.scss`)

- `@include respond-to('md') { … }`: media query **mobile-first** (`min-width`). Escribe primero el estilo base para móvil y amplía hacia arriba.
- `@include text-truncate;`: recorta el texto en una línea con puntos suspensivos.
- Keyframes disponibles: `fadeIn`, `fadeInScale`, `backdropIn`.

## Reutilización y estados en componentes

- Diseña siempre los estilos de componentes pensando en su reutilización; si dos o más componentes comparten patrones visuales o controles recurrentes, extrae estilos comunes en parciales de components/ o mixins en abstracts/ en lugar de duplicar reglas.

- Contempla y define explícitamente los distintos estados que puede atravesar un componente (p. ej., default, hover, active / selected, focus-visible, disabled, loading, error o empty) mediante modificadores BEM (--), estados de clase/atributo (.is-active, .is-loading, [aria-disabled='true']) o selectores nativos.

- Asegúrate de que los cambios de estado mantengan el contraste, la legibilidad y la estabilidad del layout (evitando saltos bruscos al pasar a active, loading o error).

## Ya resuelto en `base/_reset.scss`

No lo redefinas en los componentes: `box-sizing: border-box` y márgenes a cero, tipografía base de 14px, imágenes/SVG `display: block; max-width: 100%`, estilo de `[disabled]` (opacidad 0.6 y `not-allowed`) y `:focus-visible` con un outline accesible.

## Tema claro/oscuro

- `ThemeService` (`core/services/theme.service.ts`) guarda la preferencia (`auto | light | dark`) en `localStorage` (`theme`) y aplica el tema resuelto en `<html data-theme="light|dark">`. `auto` sigue a `prefers-color-scheme` y reacciona a sus cambios. Un script en `index.html` aplica el tema guardado antes de arrancar Angular para evitar el parpadeo.
- Además de superficies, textos y bordes, hay tokens de acento y estado: `--color-primary`, `--color-primary-hover`, `--color-primary-text` (texto/contorno sobre fondo neutro), `--color-on-primary`, `--bg-primary-soft` y los pares `--color-success`/`--bg-success`, `--color-danger`/`--bg-danger`, `--color-warning`/`--bg-warning`.
- La utilidad `.visually-hidden` (en `base/_reset.scss`) oculta un elemento a la vista manteniéndolo para lectores de pantalla.
- Los tokens de color viven en `base/_theme.scss` como propiedades CSS (`--bg-surface`, `--text-primary`, `--border-color`, …) con un valor para cada tema. Úsalos con `var(--token, <valor claro>)` en lugar de hex sueltos para superficies, textos y bordes.
- Para variantes que no encajen en un token usa `[data-theme='dark'] & { … }`. No uses `@media (prefers-color-scheme: dark)` (ignora la elección del usuario) ni `:host-context` (no tiene efecto en estilos globales).
- Los iconos (`<app-icon>`) se insertan como SVG inline con `fill`/`stroke` en `currentColor`: toman el `color` del contenedor y se adaptan solos al tema. Para cambiar su color, define `color` en el contenedor o en una clase del propio `<app-icon>` (p. ej., `.icon--danger`). Los SVG nuevos de `public/assets/icons` deben usar `currentColor` en lugar de colores fijos (salvo iconos multicolor como las banderas).

<!-- ## Presupuestos

El límite de 8 kB por estilo de componente no aplica porque no hay estilos de componente. Todo el CSS global cuenta para el presupuesto de 2 MB del bundle inicial. -->
