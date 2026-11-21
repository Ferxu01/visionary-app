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
- `groups` y `tests` se cargan en diferido con sus propios `*.routes.ts`. Rutas anidadas: `tests/templates`, `tests/marks/:id` (notas de una asignación por alumno, solo `Admin`/`Teacher`), `tests/marks/:id/evolution` (gráfica de evolución de las notas de esa asignación, solo `Admin`/`Teacher`), `tests/students/:studentId/evolution` (evolución individual de un alumno en todos sus tests asignados; acepta `?assignmentId=` para volver a esa asignación; solo `Admin`/`Teacher`), `tests/take/exam/:id`, `tests/take/practice`.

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
