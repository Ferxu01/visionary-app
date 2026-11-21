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

No hay tokens de color: los colores se escriben en hex en cada parcial.

## Mixins y animaciones (`abstracts/_keyframes.scss`)

- `@include respond-to('md') { … }`: media query **mobile-first** (`min-width`). Escribe primero el estilo base para móvil y amplía hacia arriba.
- `@include text-truncate;`: recorta el texto en una línea con puntos suspensivos.
- Keyframes disponibles: `fadeIn`, `fadeInScale`.

## Reutilización y estados en componentes

- Diseña siempre los estilos de componentes pensando en su reutilización; si dos o más componentes comparten patrones visuales o controles recurrentes, extrae estilos comunes en parciales de components/ o mixins en abstracts/ en lugar de duplicar reglas.

- Contempla y define explícitamente los distintos estados que puede atravesar un componente (p. ej., default, hover, active / selected, focus-visible, disabled, loading, error o empty) mediante modificadores BEM (--), estados de clase/atributo (.is-active, .is-loading, [aria-disabled='true']) o selectores nativos.

- Asegúrate de que los cambios de estado mantengan el contraste, la legibilidad y la estabilidad del layout (evitando saltos bruscos al pasar a active, loading o error).

## Ya resuelto en `base/_reset.scss`

No lo redefinas en los componentes: `box-sizing: border-box` y márgenes a cero, tipografía base de 14px, imágenes/SVG `display: block; max-width: 100%`, estilo de `[disabled]` (opacidad 0.6 y `not-allowed`) y `:focus-visible` con un outline accesible.

<!-- ## Tema claro/oscuro: estado actual

- `ThemeComponent` (`core/components/theme/`) guarda la elección (`auto | light | dark`) en un signal, pero todavía no la aplica al DOM.
- Algunos parciales (`_searchbar.component.scss`, `_test-form.scss`) usan `@media (prefers-color-scheme: dark)`, que sigue al sistema operativo.
- También usan `:host-context(.dark)`, que **no tiene efecto** en hojas de estilo globales. Cuando se conecte el tema, usa un selector global (p. ej. `.dark &` o `[data-theme='dark'] &`) y no `:host-context`. -->

<!-- ## Presupuestos

El límite de 8 kB por estilo de componente no aplica porque no hay estilos de componente. Todo el CSS global cuenta para el presupuesto de 2 MB del bundle inicial. -->
