## Convenciones de TypeScript

- Mantén TypeScript en modo estricto y resuelve los errores de tipo en lugar de debilitar las opciones del compilador.
- Evita any. Trata los datos provenientes de peticiones, respuestas y otros límites externos como unknown hasta que se hayan validado o acotado.
- Prefiere la inferencia de tipos para los detalles de implementación locales y los tipos explícitos en los límites exportados de los paquetes.

<!-- - Deriva los tipos de peticiones y respuestas a partir de esquemas compartidos de Zod cuando sea posible, de modo que la validación en tiempo de ejecución y los tipos estáticos se mantengan alineados. -->

- Usa import type para las importaciones que sean únicamente de tipos.
- Prefiere las uniones discriminadas al modelar un conjunto fijo de estados o resultados.
- Evita las aserciones de tipo (type assertions) y las aserciones de no nulidad (non-null assertions), a menos que la invariante esté garantizada y resulte clara a partir del código cercano.
- Mantén los tipos cerca de su implementación cuando sean privados de un solo módulo. Coloca los contratos compartidos entre aplicaciones en packages/shared.
- Marca los valores como readonly cuando quienes los llamen no deban mutarlos, y evita mutar objetos recibidos desde otra capa.
- Elige nombres descriptivos del dominio en lugar de nombres genéricos como Data, Item o Result.
