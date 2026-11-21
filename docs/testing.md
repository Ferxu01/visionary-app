## Pruebas

- Añade pruebas unitarias para la lógica de negocio, _facades_, servicios, _signals_/_computed_ y utilidades importantes.
- Las pruebas de componentes de Angular deben centrarse en los resultados visibles para el usuario y las interacciones en el DOM/plantilla (como renders con `TestBed`, entradas/salidas, estados de carga/error/vacío y cambios de tema o idioma) en lugar de en detalles internos de implementación o propiedades privadas.
- Evita acoplar las pruebas de componentes a la estructura interna de estilos o a detalles del motor 3D cuando no sean observables por el usuario; apoya las pruebas en _mocks_ en memoria y dobles limpios.
- Las pruebas de _snapshot_ son adecuadas únicamente para salidas de plantilla o estructuras estables y bien delimitadas, evitando _snapshots_ frágiles o demasiado amplios.

<!-- Ejecuta las pruebas relevantes más acotadas durante el desarrollo. Antes de abrir una *pull request*, verifica los tests, el tipado, el formato/linting y la compilación del proyecto:

```bash
npm test
npm run lint
npm run format:check
npm run build
``` -->
