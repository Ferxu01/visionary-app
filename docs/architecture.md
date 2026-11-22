# Arquitectura

## Estructura de `src/app`

| Carpeta              | Contenido                                                               |
| -------------------- | ----------------------------------------------------------------------- |
| `core/components/`   | Componentes compartidos (table, paginator, modal, stepper, dropdown, …) |
| `core/directives/`   | Directivas (`[appFeatureFlag]`)                                         |
| `core/guards/`       | `RoleGuard`, `canDeactivateFormGuard`                                   |
| `core/models/`       | Interfaces y tipos (`http.model.ts`, `role.model.ts`, …)                |
| `core/services/`     | Estado, servicios de entidad, `facade/`, `mocks/`, `roles/`             |
| `core/three-engine/` | Motor 3D → ver [three-engine.md](three-engine.md)                       |
| `layout/`            | `LayoutComponent`, `navigation/`, `sidebar/`                            |
| `pages/`             | `model-3d`, `groups`, `tests` (cada sección con sus subpáginas)         |

## Enrutado

- `app.routes.ts` envuelve todas las páginas en `LayoutComponent`. `model3d` es la ruta por defecto y la del comodín `**`.
- `groups` y `tests` se cargan en diferido con sus propios `*.routes.ts`. Rutas anidadas: `tests/templates`, `tests/marks/:id` (notas de una asignación por alumno, solo `Admin`/`Teacher`), `tests/marks/:id/evolution` (gráfica de evolución de las notas de esa asignación, solo `Admin`/`Teacher`), `tests/students/:studentId/evolution` (evolución individual de un alumno en todos sus tests asignados; acepta `?assignmentId=` para volver a esa asignación; solo `Admin`/`Teacher`), `tests/take/exam/:id` (`id` = id de la **asignación**), `tests/take/practice`. Las dos últimas llevan `canDeactivate: [confirmLeaveGuard]` para confirmar la salida con un intento en curso.

## Capa de datos

No hay backend: todo son mocks en memoria y el estado se reinicia al recargar.

```
mocks/*.mock.ts ──► CoreStateService ◄── facades (solo lectura + populate)
                          ▲                    ▲
                          └── servicios de entidad (CRUD) ──┘
```

- **`core/services/core-state.service.ts`**: única fuente de verdad. Un `WritableSignal<T[]>` por entidad (`USER`, `GROUP`, `TEST`, `TEST_ASSIGNMENT`, `TEST_RESULT`, `QUESTION`). Expone signals de solo lectura, `setStore` y `updateStore(entity, fn)`.
- **Servicios de entidad** (`tests`, `groups`, `users`, `questions`): CRUD sobre `CoreStateService`. Las listas se devuelven como `ApiResponse<T>` mediante `mapApiData()` (`core/models/http.model.ts`), que imita una API paginada: `items` + `page { desde, registropp, total }`.
- **Facades** (`core/services/facade/*.facade.service.ts`): unen datos de varias entidades.

> **Regla de dependencias:** las facades dependen **solo** de `CoreStateService`, nunca de los servicios de entidad. Los servicios de entidad sí pueden usar facades. Así el grafo de inyección no tiene ciclos.

### Usuario actual

`UserService.currentUser` es un signal fijado al primer usuario mock (modo DEMO, no muta). Para probar otro rol, cambia el orden/rol de los usuarios en `mocks/users.mock.ts` o el valor de ese signal.

## Roles y permisos

- Roles en `core/models/role.model.ts`: `Admin`, `Teacher`, `Student`, `IndividualUser`.
- **Nivel de ruta:** `RoleGuard([...roles])` (`core/guards/role.guard.ts`); si no hay acceso redirige a `/model3d`.
- **Nivel de acción:** `core/services/roles/role-policies.ts` define `ROLE_POLICIES: Record<Role, Record<Module, Action[]>>`. `PermissionService.hasAccess({ mod, action })` lo consulta; `Admin` siempre tiene acceso.
- **Nivel de plantilla:** la directiva `[appFeatureFlag]` (inputs `appFeatureFlagModule` / `appFeatureFlagAction`) oculta el elemento con `display: none` si `hasAccess` es falso. Ocultar no protege: la ruta debe llevar además su `RoleGuard`.

## Plantillas de test (`pages/tests/test-templates/test-form`)

- Formulario en tres pasos con `StepperComponent` (información → preguntas → asignación y resumen). Desde la cabecera del stepper se puede volver a cualquier paso completado.
- `numQuestions` no se edita: se guarda como el número de preguntas al finalizar. La fecha límite es opcional y no puede ser anterior a hoy (al editar se acepta la ya guardada).
- No se puede avanzar del paso 2 ni guardar sin al menos una pregunta, ni con el formulario de pregunta abierto. En opción múltiple las tres alternativas incorrectas son obligatorias y no pueden repetirse.
- Al editar, las asignaciones se actualizan por diferencia (`diffAssignments` en `test-form.util.ts`): las de los grupos que siguen seleccionados se conservan para no perder sus `TestResult`. Si se desasigna un grupo con resultados, el paso 3 avisa de cuántos se eliminarán.
- Los cambios sin guardar se detectan comparando el formulario, una huella de las preguntas (contenido y orden) y los grupos con lo guardado. Si el guard bloquea una navegación y el usuario confirma, se retoma ese destino (`blockedNavigationUrl`).

## Realización de tests (`pages/tests/test-mode`)

- **Configuración del test** (`Test`): `date` es la fecha límite (fin del día; vacía = sin límite, ver `getTestDeadline`/`isTestExpired`), `timeLimitMinutes` el tiempo máximo por intento (`null` = sin límite) y `showCorrectAnswers` si el alumno ve las respuestas correctas al terminar. Los intentos son ilimitados hasta la fecha límite.
- **Preguntas 3D** (`QuestionType.MODEL_SELECTION`): `rightAnswer` es el id de la parte (`EyePart`) y `modelType` el corte en el que se responde. Las partes seleccionables de cada corte están en `SELECTABLE_EYE_PARTS` y su nombre se traduce con `eyePartLabelKey()` (`EYE_PART_*`). El alumno responde en `ModelPartPickerComponent` (`core/components/model-part-picker`), que reutiliza `EngineService`/`SelectionService` e incluye una lista alternativa accesible. Al pulsar, se calculan todas las piezas bajo el puntero (`model-part-picker.util.ts`): se elige la primera opaca (las transparentes, como la córnea o los humores, no roban el clic) y, si hay varias superpuestas, se ofrecen como botones para cambiar. Permite separar las piezas (vista frontal) y restablecer la vista; el corte sagital arranca de lado para ver la sección. En práctica, la pieza 3D se confirma con «Comprobar respuesta» antes de corregirla. `showPartNames` (opción del profesor, desactivada por defecto) decide si se muestran los nombres de las estructuras mientras se responde: al pasar el ratón, en la pieza elegida, en las piezas superpuestas (sin nombres se recorren con «Seleccionar la siguiente») y en la lista alternativa. El visor de preguntas usa fondo oscuro, como el principal; ambos comparten la iluminación de `EngineService.setupLights`.
- **Flujo**: `test-formatter.util` convierte `Question` en `ProcessedQuestion` (opciones barajadas o modelo 3D); `TestRunnerComponent` gestiona el intento (navegador de preguntas, marcado para revisar, cronómetro con entrega automática, revisión previa y atajos A–D/1–4 y ←/→) y lo usan tanto `test-exam` como `test-practice`; `test-scoring.util` calcula la nota; `TestResultsComponent` muestra el resultado y la revisión.
- **Práctica**: corrige cada pregunta al momento y no se registra.
- **Progreso**: el examen en curso se guarda en `sessionStorage` (`test-progress.storage.ts`, clave `asignación:usuario`) para poder continuarlo tras recargar.
