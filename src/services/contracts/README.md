# Contratos de servicio

Este directorio deja preparado el proyecto para integrar un backend real.

- En esta fase se usa MSW para simular la API.
- Cuando el backend publique un contrato, el equipo puede generar tipos con openapi-typescript u Orval.
- Los componentes visuales deben consumir servicios en lugar de invocar Axios directamente.

## Pedidos (Fase 5)

Los contratos provisionales de pedidos viven en `orders.ts` y cubren listado, detalle, creación, edición de borradores, transición de estado y estadísticas. Deben contrastarse con Swagger/OpenAPI antes de conectar el backend real.
