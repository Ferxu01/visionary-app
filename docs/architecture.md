# Arquitectura

## Estructura de `src/app`

| Carpeta              | Contenido                                                                 |
| -------------------- | ------------------------------------------------------------------------- |
| `core/components/`   | Componentes compartidos (table, paginator, modal, notice, stepper, …)     |
| `core/directives/`   | Directivas (`*appCan`)                                                    |
| `core/guards/`       | `permissionGuard`, `confirmLeaveGuard`                                    |
| `core/models/`       | Interfaces y tipos (`http.model.ts`, `role.model.ts`, …)                  |
| `core/services/`     | Estado, servicios de entidad, `facade/`, `mocks/`, `roles/`               |
| `core/three-engine/` | Datos de los modelos 3D y atajos → ver [three-engine.md](three-engine.md) |
| `core/three-viewer/` | Visor 3D con angular-three → ver [three-engine.md](three-engine.md)       |
| `core/utils/`        | Utilidades compartidas (`pagination.util.ts`, `paged-list.ts`)            |
| `layout/`            | `LayoutComponent`, `navigation/`, `sidebar/`                              |
| `pages/`             | `model-3d`, `groups`, `tests`, `profile`, `subscriptions`                 |

## Enrutado

- `app.routes.ts` envuelve todas las páginas en `LayoutComponent`. `model3d` es la ruta por defecto y la del comodín `**`.
- `groups` y `tests` se cargan en diferido con sus propios `*.routes.ts`. Rutas anidadas: `tests/templates`, `tests/marks/:id` (notas de una asignación por alumno, permiso `tests:viewResults`), `tests/marks/:id/evolution` (gráfica de evolución de las notas de esa asignación, permiso `tests:viewResults`), `tests/students/:studentId/evolution` (evolución individual de un alumno en todos sus tests asignados; acepta `?assignmentId=` para volver a esa asignación; permiso `tests:viewResults`), `tests/take/exam/:id` (`id` = id de la **asignación**), `tests/take/practice`. Las dos últimas llevan `canDeactivate: [confirmLeaveGuard]` para confirmar la salida con un intento en curso.
- `subscriptions` (precios) y `subscriptions/checkout?billing=monthly|yearly` (pago) son páginas a pantalla completa, **fuera** de `LayoutComponent`, cargadas con `subscriptions.routes.ts`. Ver _Suscripciones y pago_.
- `profile` (enlace «Perfil» del sidebar, todos los roles) se carga en diferido con `profile.routes.ts`: `ProfileComponent` muestra el menú de ajustes y un `router-outlet` con los apartados `profile/account` (por defecto), `profile/security` y `profile/subscription`. Ver _Perfil_.

## Capa de datos

No hay backend: todo son mocks en memoria y el estado se reinicia al recargar.

```
mocks/*.mock.ts ──► CoreStateService ◄── facades (solo lectura + populate)
                          ▲                    ▲
                          └── servicios de entidad (CRUD) ──┘
```

- **`core/services/core-state.service.ts`**: única fuente de verdad. Un `WritableSignal<T[]>` por entidad (`USER`, `GROUP`, `TEST`, `TEST_ASSIGNMENT`, `TEST_RESULT`, `QUESTION`). Expone signals de solo lectura, `setStore` y `updateStore(entity, fn)`.
- **Servicios de entidad** (`tests`, `groups`, `users`, `questions`): CRUD sobre `CoreStateService`. Los listados que se muestran paginados tienen un método `listX(request: PageRequest): Page<T>`; para el resto de usos (selecciones, resúmenes…) hay métodos `getX()` que devuelven arrays. Ver _Paginación_.
- **Facades** (`core/services/facade/*.facade.service.ts`): unen datos de varias entidades.

> **Regla de dependencias:** las facades dependen **solo** de `CoreStateService`, nunca de los servicios de entidad. Los servicios de entidad sí pueden usar facades. Así el grafo de inyección no tiene ciclos.

### Paginación

Hay dos vocabularios y nunca se mezclan:

| Capa                       | Tipos                                                                                                            | Archivo                           |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| API (contrato del backend) | `ApiListParams { desde, registropp, busqueda? }` → `ApiResponse<T> { items, page { desde, registropp, total } }` | `core/models/http.model.ts`       |
| UI (componentes)           | `PageRequest { pageIndex, pageSize, query }` → `Page<T> { items, total, pageIndex, pageSize }`                   | `core/models/pagination.model.ts` |

- **Adaptador** (`core/utils/pagination.util.ts`): `toApiListParams()` y `fromApiResponse()` traducen entre ambos (`desde = pageIndex * pageSize`). Solo los usan los servicios.
- **Simulación de la API:** mientras no hay backend, `paginate(items, request, searchFields)` pasa por el mismo contrato (`mockApiList()` filtra por `busqueda` sin distinguir mayúsculas ni tildes, recorta y, si `desde` se sale del total, devuelve la última página). Los campos de búsqueda de cada entidad son una constante `SearchFields<T>` en su servicio.
- **Con backend**, solo cambia el cuerpo del método `listX` del servicio:
  ```ts
  listGroups(request: PageRequest): Promise<Page<Group>> {
    return firstValueFrom(
      this.http.get<ApiResponse<Group>>('/groups', { params: { ...toApiListParams(request) } }),
    ).then(fromApiResponse);
  }
  ```
- **Estado en la página** (`core/utils/paged-list.ts`): `pagedList({ load })` (o `pagedList({ key, load })` si depende de un id de ruta u otros datos; `key` nulo = no carga) crea el estado del listado sobre `resource`, así que `load` puede ser síncrono o asíncrono. Expone `page()` (última página cargada, sin parpadeo entre cargas), `isLoading()`, `setPage(event)`, `setQuery(query)` (vuelve a la primera página) y `reload()` (llamarlo tras crear, editar o borrar desde la misma página, como se haría con una API).
- **Plantilla:** `app-table` no tiene estado: recibe `[page]` e `[isLoading]` y emite `(pageChanged)`.
  ```html
  <app-searchbar (searchChanged)="groups.setQuery($event)" />
  <app-table
    [page]="groups.page()"
    [isLoading]="groups.isLoading()"
    (pageChanged)="groups.setPage($event)"
  ></app-table>
  ```
- Listas que no son tablas (tarjetas de `test-mode`) usan el mismo helper con `key: () => this.cards()` y `load: (request, cards) => paginate(cards, request)`.

### Usuario actual

`UserService.currentUser` es un `computed` sobre el store `USER` para el id del primer usuario mock (modo DEMO), así que refleja al momento los cambios del perfil (`updateCurrentUser`). Con `DEMO_MODE` (`core/services/demo/demo-mode.ts`) el sidebar muestra el selector «Ver como» (`layout/demo-user-switcher/`), que cambia entre los usuarios de `DEMO_USER_IDS` con `switchDemoUser`, vuelve a `/model3d` y lo recuerda en `sessionStorage`. `u1` es el profesor de todos los grupos.

## Roles y permisos

- Roles en `core/models/role.model.ts`: `Admin`, `Teacher`, `Student`, `IndividualUser`.
- **Matriz:** `core/services/roles/role-policies.ts` define `ROLE_POLICIES`, la única fuente de verdad. Lo que no figura está denegado.

| Permiso                | Permite                                              | Admin | Teacher | Student | IndividualUser |
| ---------------------- | ---------------------------------------------------- | :---: | :-----: | :-----: | :------------: |
| `groups:view`          | Ver sus grupos y su detalle                          |  Sí   |   Sí    |   Sí    |       No       |
| `groups:manage`        | Crear, editar y borrar grupos; gestionar sus alumnos |  Sí   |   Sí    |   No    |       No       |
| `groups:assignTeacher` | Elegir el profesor de un grupo                       |  Sí   |   No    |   No    |       No       |
| `tests:take`           | Ver los tests asignados, hacer exámenes y practicar  |  Sí   |   Sí    |   Sí    |       Sí       |
| `tests:manage`         | Plantillas: ver, crear, editar y borrar              |  Sí   |   Sí    |   No    |       No       |
| `tests:assign`         | Asignar y desasignar tests                           |  Sí   |   Sí    |   No    |       No       |
| `tests:viewResults`    | Ver notas y evolución de los alumnos                 |  Sí   |   Sí    |   No    |       No       |

- **Consulta:** `PermissionService.can(permiso)`. No compares `currentUser().rol` para decidir permisos.
- **Rutas:** `permissionGuard(permiso)` (`core/guards/permission.guard.ts`); sin permiso redirige a `/model3d`.
- **Plantillas:** `*appCan="'permiso'"` (`core/directives/can.directive.ts`) no crea el elemento sin permiso. En columnas de `app-table`, usa `@if`.
- **Propiedad:** además del permiso, cada recurso tiene un único profesor (`Group.teacherId`, `Test.teacherId`, `Question.teacherId`). `PermissionService.owns(id)` / `canOn(permiso, id)`; `Admin` gestiona los de cualquiera. El alumno ve los grupos en los que está (`Group.students`), en modo lectura: profesor con su correo y compañeros sin correo. En «Tests asignados» solo recibe sus propios resultados.
- **Rutas con id:** `core/guards/ownership.guard.ts` (`ownGroupGuard`, `viewGroupGuard`, `ownTestGuard`, `ownAssignmentGuard`, `ownStudentGuard`, `enrolledAssignmentGuard`).
- **Borrado y desasignación:** borrar un grupo elimina sus asignaciones y resultados (el modal indica cuántos). «Aprobados (%)» es siempre alumnos aprobados sobre los que lo han realizado. Las notas de un alumno desasignado se conservan, pero no cuentan en las estadísticas del grupo.
- **Servicios:** los listados filtran por propietario y las escrituras no hacen nada sin permiso. Quien crea un grupo o una plantilla es su profesor, salvo que un `Admin` (organiza el centro) asigne otro profesor al grupo desde su formulario. Al traspasarlo, las plantillas asignadas siguen siendo de su autor.
- **Límites:** todo se comprueba en el cliente; con backend, el servidor debe autorizar cada operación.

## Formularios (Signal Forms)

Todos los formularios usan Signal Forms (`@angular/forms/signals`); no se usan `ReactiveFormsModule` ni `ngModel`. Ejemplos: `pages/groups/group-form` (simple) y `pages/tests/test-templates/test-form` (validación condicional y a nivel de formulario).

- **Modelo:** una interfaz con el valor del formulario y un `signal<Modelo>()` inicializado con los datos guardados (sin `patchValue`). Los textos opcionales usan `''` en el modelo y se convierten a `null` al guardar.
- **Esquema:** `form(modelo, (path) => { ... }, { submission: { action } })` con `required`, `min`, `validate` (errores `{ kind }`) y `required(..., { when })` para reglas condicionales. La lógica de validación reutilizable va en funciones puras testeables (p. ej. `isPastDate`, `hasDuplicatedAnswers` en `test-form.util.ts`), no en `ValidatorFn`.
- **Plantilla:** `<form [formRoot]="miForm">` (evita el envío nativo, marca todo como tocado y ejecuta `action` solo si es válido) y `[formField]="miForm.campo"` en cada control. Estado con `miForm.campo().touched()`/`invalid()`/`errors()`; `hasErrorKind(errors, kind)` para errores concretos. No añadas atributos de validación nativos (`min`, `required`) que ya define el esquema.
- **Efectos secundarios de un cambio** (p. ej. vaciar la respuesta al cambiar de tipo): handler explícito `(change)` que actualiza el modelo, no suscripciones ni `effect`. Los radios con valores no string (enums numéricos) se enlazan a mano con `[checked]`/`(change)` y `markAsDirty()`.
- **Cambios sin guardar:** el componente implementa `ConfirmsLeave` y la ruta declara `canDeactivate: [confirmLeaveGuard]`. `canLeave()` devuelve `!miForm().dirty() || modal().ask()`; `ModalComponent.ask()` abre el modal y resuelve `true`/`false` según la decisión. Tras guardar, `miForm().reset()` (o un flag `saved` si la detección no depende solo del formulario) para salir sin preguntar.

## Perfil (`pages/profile`)

- **Menú:** los apartados se declaran en `profile-sections.ts` (`SettingsSection`: `available` con `link` o `upcoming`). Notificaciones y Equipo están previstos como `upcoming`: se muestran deshabilitados con la etiqueta «Próximamente». Para activarlos, cambia su estado, añade `link` y su ruta hija.
- **Cuenta:** formulario de nombre, apellidos y correo (obligatorios; correo válido) y foto de perfil elegida desde el dispositivo (`profile-photo.util.ts`: solo imágenes de hasta 2 MB, guardadas como `data:` URL). El modelo es un `linkedSignal` de los datos guardados; «Guardar» solo se habilita si hay cambios (comparando los valores recortados) y el formulario es válido. `UserService.updateCurrentUser` rechaza un correo ya usado por otro usuario (aviso de error).
- **Seguridad:** sin autenticación no hay contraseña que cambiar, así que solo muestra un aviso. El formulario se añadirá junto con las cuentas de usuario.
- **Suscripción:** muestra los planes de `core/services/subscriptions/subscription-plans.ts` con su precio mensual (el educativo, «A medida»). `planForRole` marca el plan del usuario (`IndividualUser` → individual; `Teacher`/`Student` → educativo; `Admin` → ninguno). Es solo de lectura; «Ver planes y precios» lleva a `/subscriptions`.
- Cuenta implementa `ConfirmsLeave`. Los avisos de éxito, error o información usan `NoticeComponent` (`core/components/notice`).

## Visor 3D (`pages/model-3d`)

- Se carga bajo demanda con `model-3d.routes.ts`, que registra `provideNgtRenderer()` (el renderer de angular-three). Muestra el estado de carga y, si falla, un botón para reintentar. El corte elegido decide el modelo y su despiece.
- Panel lateral (hoja inferior en móvil): corte, despiece, zoom, enfocar (H), mover (G) y lista de piezas, que se pueden aislar y ocultar. El doble clic enfoca una pieza.
- El estado de la vista son señales del componente; `linkedSignal` lo reinicia al cambiar de corte o restablecer. Un gesto de arrastre no cambia la selección; en modo mover, arrastrar desplaza la pieza seleccionada.
- **Fichas anatómicas** (`EyeInfoService`): una por parte, con los textos en `public/i18n` (`EYE_INFO_*`, `PATHOLOGY_*`). Son un **borrador pendiente de revisión por un especialista**, y así se indica en la ficha y en el PDF. Las imágenes son de prueba, enlazadas desde Wikimedia Commons (`upload.wikimedia.org` y `thumb.wikimedia.org`, permitidos en la CSP): Al pulsar una se abre a pantalla completa (`<dialog>`) con el archivo original. Cada una declara en `eye-images.ts` su autor, licencia y página de origen, que se muestran bajo la imagen y se incluyen en el `creditos.txt` del ZIP: al cambiar una imagen hay que actualizar esos datos.
- Los menús de corte, tema e idioma (`DropdownComponent`) se recorren con Tab y se cierran con Escape o al salir el foco.

## Plantillas de test (`pages/tests/test-templates/test-form`)

- Formulario en tres pasos con `StepperComponent` (información → preguntas → asignación y resumen). Desde la cabecera del stepper se puede volver a cualquier paso completado.
- `numQuestions` no se edita: se guarda como el número de preguntas al finalizar. La fecha límite es opcional y no puede ser anterior a hoy (al editar se acepta la ya guardada).
- Borrar una plantilla elimina en cascada sus preguntas, asignaciones y resultados (`TestsService.deleteTest`); el modal indica antes cuántas asignaciones y resultados se perderán.
- No se puede avanzar del paso 2 ni guardar sin al menos una pregunta, ni con el formulario de pregunta abierto. En opción múltiple las tres alternativas incorrectas son obligatorias y no pueden repetirse.
- Al editar, las asignaciones se actualizan por diferencia (`diffAssignments` en `test-form.util.ts`): las de los grupos que siguen seleccionados se conservan para no perder sus `TestResult`. Si se desasigna un grupo con resultados, el paso 3 avisa de cuántos se eliminarán.
- Los cambios sin guardar se detectan comparando el formulario, una huella de las preguntas (contenido y orden) y los grupos con lo guardado. Si hay cambios, `canLeave()` devuelve `unsavedChangesModal().ask()` y el router espera la respuesta; tras guardar, el flag `saved` evita preguntar.

## Realización de tests (`pages/tests/test-mode`)

- **Configuración del test** (`Test`): `date` es la fecha límite (fin del día; vacía = sin límite, ver `getTestDeadline`/`isTestExpired`), `timeLimitMinutes` el tiempo máximo por intento (`null` = sin límite) y `showCorrectAnswers` si el alumno ve las respuestas correctas al terminar. Los intentos son ilimitados hasta la fecha límite.
- **Preguntas 3D** (`QuestionType.MODEL_SELECTION`): `rightAnswer` es el id de la parte (`EyePart`) y `modelType` el corte en el que se responde. Las partes seleccionables de cada corte están en `SELECTABLE_EYE_PARTS` y su nombre se traduce con `eyePartLabelKey()` (`EYE_PART_*`). El alumno responde en `ModelPartPickerComponent` (`core/components/model-part-picker`), que usa el visor compartido de `core/three-viewer` (su ruta `tests/take` registra `provideNgtRenderer()`) e incluye una lista alternativa accesible. Al pulsar, se calculan todas las piezas bajo el puntero (`model-part-picker.util.ts`): se elige la primera opaca (las transparentes, como la córnea o los humores, no roban el clic) y, si hay varias superpuestas, se ofrecen como botones para cambiar. Permite separar las piezas (vista frontal) y restablecer la vista; el corte sagital arranca de lado para ver la sección. En práctica, la pieza 3D se confirma con «Comprobar respuesta» antes de corregirla. `showPartNames` (opción del profesor, desactivada por defecto) decide si se muestran los nombres de las estructuras mientras se responde: al pasar el ratón, en la pieza elegida, en las piezas superpuestas (sin nombres se recorren con «Seleccionar la siguiente») y en la lista alternativa. El visor de preguntas usa fondo oscuro, como el principal; ambos comparten la escena `ModelSceneComponent`.
- **Flujo**: `test-formatter.util` convierte `Question` en `ProcessedQuestion` (opciones barajadas o modelo 3D); `TestRunnerComponent` gestiona el intento (navegador de preguntas, marcado para revisar, cronómetro con entrega automática, revisión previa y atajos A–D/1–4 y ←/→) y lo usan tanto `test-exam` como `test-practice`; `test-scoring.util` calcula la nota; `TestResultsComponent` muestra el resultado y la revisión.
- **Práctica**: corrige cada pregunta al momento y no se registra.
- **Plazo y práctica**: al llegar la fecha límite se entrega el intento en curso (la cuenta atrás aparece en la última hora si no hay tiempo máximo) y no se registran intentos empezados después. La práctica excluye las preguntas de los exámenes asignados al usuario hasta que vencen y tienen la revisión activada.
- **Progreso**: el examen en curso se guarda en `sessionStorage` (`test-progress.storage.ts`, clave `asignación:usuario`) para poder continuarlo tras recargar.

## Suscripciones y pago (`pages/subscriptions`)

- **Catálogo** (`core/services/subscriptions/subscription-plans.ts`, tipos en `core/models/subscription.model.ts`): `SUBSCRIPTION_PLANS` con sus ventajas y precios (`pricing: { monthly, yearly }` en euros; `null` = sin precio fijo). Individual: 25 €/mes o 200 €/año, destacado como popular. No se ofrece periodo de prueba: sin backend no se puede aplazar el primer cobro. Educativo: sin precio, se contrata escribiendo a `VISIONARY_CONTACT_EMAIL` (dirección provisional). Las equivalencias (`yearlyMonthlyEquivalent`, `monthlyYearlyEquivalent`, `yearlySavingsPercent`) y `formatPrice` (sin decimales si el importe es entero) son funciones puras.
- **Precios** (`pricing/`): correo y avatar del usuario con «Cerrar sesión» (sin autenticación solo sale del flujo, a `/`), selector mensual/anual (radios nativos), tarjetas de los planes y preguntas frecuentes (`pricing-faqs.ts`, con `<details>`). «Suscribirme» abre el pago con `?billing=` de la periodicidad elegida.
- **Pago** (`checkout/`): el query param `billing` llega como input (`withComponentInputBinding`); cualquier otro valor se trata como mensual. Botón oficial de PayPal, Apple Pay y Google Pay (simulados) y formulario de tarjeta: el titular es un input con Signal Forms y número, caducidad y CVC son iframes de Stripe Elements (Stripe formatea, valida y traduce sus mensajes; la app nunca ve los datos de la tarjeta). Los Elements copian el estilo del input del titular y se actualizan al cambiar de tema o idioma; el botón de PayPal se vuelve a dibujar al cambiar de idioma. Si un SDK no carga (sin conexión, bloqueador de anuncios) se muestra un aviso con «Reintentar». El resumen permite cambiar de periodicidad. Tras pagar se liberan los iframes, se oculta el formulario, el foco pasa al mensaje de bienvenida y se puede descargar el recibo en PDF (`payment-receipt.ts`, jsPDF cargado bajo demanda, con la referencia de la pasarela) o ir a `/model3d`.
- **Pasarelas en modo de prueba** (`core/services/payments/`). Ningún camino puede mover dinero real:
  - `payment-gateways.config.ts`: `PAYMENT_GATEWAYS_CONFIG` con las credenciales **públicas** (la clave `pk_test_…` de la cuenta de Stripe en modo de prueba y el client ID de la app de sandbox de PayPal del proyecto). Nunca se ponen claves secretas en el front.
  - `stripe-gateway.service.ts`: carga Stripe.js bajo demanda y **se niega a arrancar si la clave no empieza por `pk_test_`**. Crea un PaymentMethod de prueba (`pm_…`) con `stripe.createPaymentMethod`. Cobrarlo exige un PaymentIntent creado en un servidor con la clave secreta; sin backend esa confirmación la simula `PaymentService`, que rechaza las tarjetas terminadas en `0002` (rechazo) y `9995` (fondos insuficientes), como las de prueba de Stripe.
  - `paypal-gateway.service.ts`: carga el PayPal JS SDK (v5) **siempre con `environment: 'sandbox'`** (sandbox.paypal.com no acepta client ID de producción). Crea y captura el pedido desde el cliente (`actions.order.create` / `capture`), algo que PayPal permite sin servidor. Para completar el pago hace falta una cuenta personal de sandbox (developer.paypal.com → Sandbox accounts).
  - `payment.service.ts`: con la autorización de la pasarela (`PaymentAuthorization`) emite el recibo; Apple Pay y Google Pay se simulan por completo. El pago se registra en `PendingTasks` mientras se procesa.
  - Con backend: el servidor crea el PaymentIntent (Stripe) o el pedido (PayPal) y el front solo lo confirma; cambian `StripeGatewayService.createPaymentMethod` → `confirmCardPayment` y el `createOrder`/`onApprove` de PayPal para llamar a la API.
  - En los tests, `StripeGatewayService` y `PayPalGatewayService` se sustituyen por dobles (ver `checkout.component.spec.ts`): Vitest/jsdom no carga SDK externos.

## Despliegue y cabeceras de seguridad

- `vercel.json` define las cabeceras. Se aplican ya `frame-ancestors 'none'`, `X-Frame-Options`, `nosniff`, `Referrer-Policy` y `Permissions-Policy`. La CSP completa está en `Content-Security-Policy-Report-Only`: avisa en la consola sin bloquear. Al añadir un origen externo (imágenes, SDK, API), añádelo también ahí.
- Producción usa `inlineCritical: false` (`angular.json`): el CSS crítico en línea de Angular necesita un manejador inline que la CSP bloquearía.
- En `.github/workflows/deploy.yml`, las _actions_ van fijadas por SHA y Vercel CLI por versión; se actualizan a mano. No se despliega si fallan formato, lint o tests.
