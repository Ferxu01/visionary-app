## Convenciones de Angular

- Usa componentes _standalone_ y detección de cambios `OnPush` por defecto (sin declarar `standalone: true` ni `changeDetection: ChangeDetectionStrategy.OnPush` explícitamente, ya que son el estándar) y mantén cada componente enfocado en una única responsabilidad clara, priorizando componentes presentacionales (_dumb_) que deleguen la lógica de estado.
- Todos los componentes deben seguir el formato `<nombre>.component.ts` y `<nombre>.component.html` en _kebab-case_.
  - _Ejemplo válido:_ `user-profile.component.ts` y `user-profile.component.html`
  - _Ejemplo inválido:_ `UserProfile.ts` o `user-profile.ts`.
- Además no se declarará `styleUrl` ni `styles`. Todos los estilos serán globales, descritos en `docs\angular-conventions.md`.
- Mantén el estado local con `signal()` lo más cerca posible de donde se utiliza. Elévalo a un servicio o _facade_ únicamente cuando varios componentes necesiten coordinarse realmente a través de él.
- No copies los datos provenientes de una señal o recurso en otro `signal()` local. Reserva `signal()` local para estado efímero de la interfaz y formularios, y usa `linkedSignal()` solo cuando necesites un estado local editable que se reinicie al cambiar una fuente.
- Usa `computed()` para cualquier valor que pueda derivarse de otras señales durante la evaluación. Reserva `effect()` exclusivamente para efectos secundarios reales (sincronización con el DOM, Three.js, `localStorage` o analíticas), evitando actualizar estado dentro de ellos.
- Usa siempre la cláusula `track` en los bloques `@for` con identificadores estables del dominio (como `id`) en lugar del índice `$index`.
- Nombra los métodos manejadores de eventos en la clase con el prefijo `on` o `handle` de forma consistente (p. ej., `onSelectMesh()`), y nombra las salidas (`output()`) con nombres de eventos sin el prefijo `on` (p. ej., `meshSelected = output<string>()`).
- Prioriza el uso de la API de Signal Forms (ver documentación oficial) para gestionar el estado, los modelos y la validación de formularios. Mantén los formularios accesibles mediante teclado, asocia cada control con su `<label>` mediante `for`/`id`, utiliza el flujo de control `@if` para anunciar errores de validación con `role="alert"` o `aria-live`, y tipa estrictamente el modelo del formulario con una interfaz (`form(signal<Modelo>(...), schema)`). Detalles del patrón en `docs/architecture.md` (sección «Formularios»).
- Extrae un componente hijo, directiva o función reutilizable con señales cuando hacerlo clarifique la responsabilidad o permita reutilización real, no únicamente para reducir el número de líneas.
- Preserva y restaura el foco de forma explícita al abrir y cerrar diálogos o paneles modales (apoyándote en Angular CDK `cdkTrapFocus` o en el elemento nativo `<dialog>`).
