# Restaurant System Frontend

## Instalación

1. Instala dependencias con `npm install`.
2. Copia `.env.example` a `.env` y ajusta la URL base si es necesario.
3. Inicia el entorno de desarrollo con `npm run dev`.

## Cuentas simuladas

- Administrador: admin@restaurant.system / Admin123!
- Mesero: mesero@restaurant.system / Mesero123!

## Scripts

- `npm run dev`
- `npm run build`
- `npm run lint`
- `npm run test`
- `npm run test:e2e`
- `npm run verify:msw-navigation`
- `npm run verify:tables`
- `npm run verify:orders`

## Arquitectura

- `src/features` contiene módulos funcionales.
- `src/services` encapsula API y contratos.
- `src/store` concentra el estado global.
- `src/tests` agrupa pruebas iniciales.

## Gestión del Menú

La Fase 3 implementa el módulo administrativo `/menu` en `src/features/menu`, separado por `api`, `components`, `hooks`, `schemas`, `types`, `utils` y `MenuPage.tsx`. Permite administrar categorías, platos, precios, imágenes, disponibilidad, estado activo/inactivo, destacados, alérgenos, etiquetas alimentarias, tiempos de preparación, orden visual y reglas de eliminación simuladas.

Permisos:

- `admin`: acceso completo de lectura y escritura para categorías y platos.
- `manager`: acceso de solo lectura con búsqueda, filtros, ordenamiento, paginación y drawer de detalle.
- `receptionist`, `waiter`, `cook` y `cashier`: sin acceso administrativo a `/menu`.

Persistencia mock:

- El repositorio `src/mocks/mock-menu-repository.ts` usa IndexedDB con stores separadas para categorías, platos y metadatos.
- El seed inicial se aplica solo cuando el repositorio está vacío: 6 categorías y 24 platos/productos con precios RD$.
- Las imágenes se guardan como Data URL validada (`image/jpeg`, `image/png`, `image/webp`, máximo 2 MB). Las URL `blob:` no se persisten.
- Los datos mock se reinician solo en desarrollo o pruebas mediante helpers como `resetMockMenuData()`; no se usa localStorage como base de datos.

Endpoints mock provisionales:

- `GET /api/menu/items`
- `GET /api/menu/items/:id`
- `POST /api/menu/items`
- `PUT /api/menu/items/:id`
- `PATCH /api/menu/items/:id/status`
- `PATCH /api/menu/items/:id/availability`
- `PATCH /api/menu/items/:id/featured`
- `DELETE /api/menu/items/:id`
- `GET /api/menu/categories`
- `POST /api/menu/categories`
- `PUT /api/menu/categories/:id`
- `PATCH /api/menu/categories/:id/status`
- `PATCH /api/menu/categories/reorder`
- `DELETE /api/menu/categories/:id`
- `GET /api/menu/stats`

Estos contratos son provisionales para MSW y deben validarse o reemplazarse cuando exista Swagger/OpenAPI del backend real.

Validación recomendada para cerrar la fase:

- `npm.cmd run typecheck`
- `npm.cmd run lint`
- `npm.cmd run test`
- `npm.cmd run test`
- `npm.cmd run build`
- `npm.cmd run verify:msw-navigation`
- `npm.cmd run verify:tables`

## Gestión de Mesas

La Fase 4 implementa el módulo operativo `/mesas` en `src/features/tables`, separado por `api`, `components`, `hooks`, `schemas`, `types`, `utils` y `TablesPage.tsx`. Permite visualizar mesas agrupadas por áreas, crear y editar mesas, administrar zonas, asignar meseros, registrar ocupación, reservas básicas, limpieza, fuera de servicio, detalle y actividad reciente.

Permisos:

- `admin`: acceso completo, incluida eliminación definitiva de mesas y áreas vacías.
- `manager`: acceso operativo y estructural completo, sin eliminación definitiva.
- `receptionist`: consulta, reserva, ocupación, cancelación de reservas y asignación de meseros.
- `waiter`: consulta, ocupación permitida y flujo de limpieza.
- `cook` y `cashier`: sin acceso a `/mesas`.

Estados y reglas:

- `available`: puede reservarse, ocuparse o marcarse fuera de servicio por roles autorizados.
- `reserved`: conserva una reserva operativa básica, puede ocuparse o cancelarse.
- `occupied`: requiere grupo sentado, puede pasar a limpieza si no tiene pedidos activos.
- `cleaning`: puede finalizarse para volver a disponible.
- `outOfService`: no puede ocuparse ni reservarse hasta reactivarse.

Persistencia mock:

- `src/mocks/mock-tables-repository.ts` usa IndexedDB con stores `areas`, `tables`, `tableActivity` y metadatos.
- El seed inicial se aplica solo cuando el repositorio está vacío: 4 áreas y 18 mesas con estados, capacidades, meseros, reservas y actividad.
- Las pruebas reinician el repositorio con `resetMockTablesData()` y validan recarga mediante `reloadMockTablesData()`.
- Los handlers devuelven JSON controlado para errores internos y evitan falsos `Network Error`.

Endpoints mock provisionales:

- `GET /api/tables`
- `GET /api/tables/:id`
- `POST /api/tables`
- `PUT /api/tables/:id`
- `PATCH /api/tables/:id/status`
- `PATCH /api/tables/:id/assign-waiter`
- `POST /api/tables/:id/occupy`
- `POST /api/tables/:id/reserve`
- `POST /api/tables/:id/cancel-reservation`
- `POST /api/tables/:id/start-cleaning`
- `POST /api/tables/:id/finish-cleaning`
- `DELETE /api/tables/:id`
- `GET /api/tables/areas`
- `POST /api/tables/areas`
- `PUT /api/tables/areas/:id`
- `PATCH /api/tables/areas/:id/status`
- `PATCH /api/tables/areas/reorder`
- `DELETE /api/tables/areas/:id`
- `GET /api/tables/stats`
- `GET /api/tables/:id/activity`

Estos contratos son provisionales para MSW y deben validarse o reemplazarse cuando exista Swagger/OpenAPI del backend real.

Validación recomendada para cerrar la fase:

- `npm.cmd run typecheck`
- `npm.cmd run lint`
- `npm.cmd run test`
- `npm.cmd run test`
- `npm.cmd run build`
- `npm.cmd run verify:msw-navigation`
- `npm.cmd run verify:tables`


## Gestión de Pedidos

La Fase 5 implementa el módulo operativo `/pedidos` en `src/features/orders`, separado por `api`, `components`, `hooks`, `schemas`, `types`, `utils` y `OrdersPage.tsx`. El flujo permite crear pedidos para mesas ocupadas, seleccionar un mesero activo, agregar platos disponibles, definir cantidades y notas, editar borradores, enviar comandas a cocina y avanzar el estado hasta servido o cancelado.

Permisos:

- `admin`: acceso completo a todos los pedidos, creación/edición, cancelación y avance de estados operativos (`sent`, `preparing`, `ready`, `served`).
- `waiter`: acceso a sus propios pedidos, creación/edición de borradores, envío a cocina, cancelación permitida y marcado como servido cuando el pedido está listo.
- `manager`, `receptionist`, `cook` y `cashier`: sin acceso a `/pedidos` en esta fase. El módulo de cocina se mantiene separado para una fase posterior.

Estados y reglas:

- `draft`: pedido editable antes de ser enviado.
- `sent`: comanda enviada a cocina.
- `preparing`: pedido en preparación.
- `ready`: pedido listo para servir.
- `served`: pedido cerrado como servido.
- `cancelled`: pedido cerrado por cancelación.
- Solo se crean pedidos para mesas con estado `occupied`.
- Solo se agregan platos `active` y `available`.
- Las referencias activas de mesas y platos se recalculan automáticamente a partir de los pedidos abiertos, bloqueando eliminaciones o limpieza cuando existen operaciones activas.

Persistencia mock:

- `src/mocks/mock-orders-repository.ts` usa IndexedDB con una store de pedidos y metadatos de consecutivos.
- El seed inicial incluye cuatro pedidos de distintos estados para demostrar el tablero y las transiciones.
- `src/mocks/orders-handlers.ts` sincroniza `activeOrderReferences` con los repositorios de Mesas y Menú, evitando estados inconsistentes entre módulos.
- Las pruebas pueden reiniciar o recargar el repositorio con `resetMockOrdersData()` y `reloadMockOrdersData()`.

Endpoints mock provisionales:

- `GET /api/orders`
- `GET /api/orders/:id`
- `POST /api/orders`
- `PUT /api/orders/:id`
- `PATCH /api/orders/:id/status`
- `GET /api/orders/stats`

Estos contratos son provisionales para MSW y deben validarse o reemplazarse cuando exista Swagger/OpenAPI del backend real.

Validación recomendada para cerrar la fase:

- `npm.cmd run typecheck`
- `npm.cmd run lint`
- `npm.cmd run test`
- `npm.cmd run build`
- `npm.cmd run verify:msw-navigation`
- `npm.cmd run verify:tables`
- `npm.cmd run verify:orders`

## Decisiones tecnicas

- La Fase 5 reemplaza el placeholder de `/pedidos` por un módulo real con arquitectura por funcionalidades, contratos provisionales en `src/services/contracts/orders.ts`, API tipada y TanStack Query.
- El repositorio mock de pedidos persiste líneas, totales, estados y actividad; al abrir o cerrar pedidos sincroniza las referencias activas de mesas y platos para mantener reglas de dominio entre módulos.
- El mesero queda limitado desde la interfaz a sus propios pedidos mediante `waiterId`, mientras el administrador mantiene una vista global. La autorización definitiva deberá validarse en backend real.
- `scripts/verify-orders.mjs` recorre el flujo principal de creación y estados, verifica roles y genera capturas responsivas en `artifacts/orders`.

- La Fase 4 agrega contratos provisionales en `src/services/contracts/tables.ts` y handlers MSW en `src/mocks/tables-handlers.ts`; el cliente reutiliza `apiClient` y TanStack Query invalida listados, detalle, actividad, áreas y estadísticas.
- Las transiciones de mesas viven centralizadas en `src/features/tables/utils/table-utils.ts`, evitando condiciones dispersas en componentes.
- Los meseros de Mesas se consultan desde el servicio existente de Usuarios; no se duplica el seed de usuarios y los meseros bloqueados o inactivos no aparecen como asignables.
- Las eliminaciones exitosas de mesas y áreas devuelven `204 No Content`; el cliente no intenta parsear cuerpo en respuestas vacías.
- `scripts/verify-tables.mjs` ejecuta Vite en puerto 5173 estricto, recorre los flujos principales de `/mesas`, valida permisos y genera capturas responsivas en `artifacts/tables`.
- Los tokens visuales se importan desde `src/index.css` para que las variables CSS estén disponibles desde el entry global.
- Los fondos borgona del login y sidebar usan clases CSS dedicadas en `App.css`; esto evita valores arbitrarios de Tailwind con espacios dentro de `linear-gradient(...)`.
- El grafico de metodos de pago usa dona con leyenda interna para evitar etiquetas SVG recortadas en viewports estrechos.
- El header y las grillas del dashboard usan contenedores con `min-width: 0` y quiebres responsive para evitar overflow horizontal.
- La fase 1.2 del login usa el logo real dentro de un contenedor circular con `overflow: hidden` para ocultar las esquinas del archivo sin modificar la imagen.
- La animacion del logo se resolvio con CSS y un estado ligero de React para inclinacion por cursor, respetando `prefers-reduced-motion`.
- La Fase 2 implementa `src/features/users` como modulo aislado: componentes visuales, hooks, esquemas Zod, utilidades y capa `api/users-api.ts` consumiendo el `apiClient` central.
- Los contratos provisionales de usuarios viven en `src/services/contracts/users.ts`; con `VITE_API_BASE_URL=/api` resuelven `GET /api/users`, `GET /api/users/:id`, `POST /api/users`, `PUT /api/users/:id`, `PATCH /api/users/:id/status` y `DELETE /api/users/:id`. Deben reemplazarse o validarse cuando el backend entregue Swagger/OpenAPI.
- MSW usa `src/mocks/mock-users-repository.ts` como repositorio mock persistente en desarrollo: los 36 usuarios iniciales se aplican solo como seed cuando IndexedDB esta vacio y las pruebas lo reinician con `resetMockUsersData()`.
- Las fotos de Usuarios se serializan como Data URL en `User.photoUrl` para que IndexedDB pueda restaurarlas despues de recargar o reiniciar Vite. Las referencias `blob:` heredadas se descartan antes de guardar o renderizar y el componente de avatar vuelve a iniciales si la imagen no carga.
- Las credenciales mock viven separadas del modelo publico `User`; se guardan con PBKDF2, salt por usuario y hash SHA-256. Las contrasenas temporales no se devuelven en respuestas publicas, no se guardan en localStorage y se eliminan al borrar el usuario.
- Las pruebas de Usuarios reinician MSW, Zustand, localStorage, timers y datos mock en cada caso. El debounce de búsqueda no reinicia la página durante el montaje, evitando inestabilidad en paginación.
- El frontend oculta y bloquea acciones para `manager` y roles no autorizados, pero la autorización definitiva debe validarse en backend antes de conectar endpoints reales.
- La corrección de comunicación de Usuarios deja MSW activo por defecto en desarrollo salvo `VITE_USE_MOCK_API=false`. La causa raíz era que React se montaba sin iniciar el worker y Axios intentaba consultar `http://localhost:5000/api/users`, por lo que el navegador fallaba contra un backend inexistente.
- El login persiste "Recordarme" separado de la sesion: solo guarda `restaurant-system-remembered-email` y `restaurant-system-remember-login`; nunca guarda contrasenas. Los 401/403 esperados de `/api/auth/login` se manejan como respuestas de dominio para mostrar mensajes sin disparar errores tecnicos globales.
- La recuperacion mock de contrasena usa contratos provisionales en `src/services/contracts/auth.ts` y endpoints `POST /api/auth/forgot-password`, `POST /api/auth/verify-reset-code` y `POST /api/auth/reset-password`. Los codigos y reset tokens viven solo en el repositorio privado mock, se guardan con PBKDF2/salt, expiran a los 10 minutos, admiten cinco intentos y el `devResetCode` solo se devuelve en desarrollo con MSW habilitado.
- La recuperacion mock toma como fuente de verdad a los usuarios seed publicos, no solo a las credenciales privadas ya materializadas; si un seed como `diego.brito@restaurant.system` no tenia credencial previa, el reset crea su hash PBKDF2 privado al confirmar la nueva contrasena.
- MSW no define handlers catch-all para rutas SPA: Vite y React Router resuelven documentos como `/login`, mientras MSW solo mockea `/api`.
- MSW usa un ciclo de vida simple en desarrollo: un unico `setupWorker`, una promesa singleton para `worker.start` y sin `unregister`, `registration.update` ni `worker.stop` durante arranque, logout o HMR.
- El Header ahora usa `src/routes/route-catalog.ts` para búsqueda global y permisos; la campana consume un servicio mock de notificaciones y solo persiste ids leídos como preferencia local no sensible.
- MSW se registra con `serviceWorker.url=/mockServiceWorker.js` y `onUnhandledRequest` solo advierte para rutas `/api` no manejadas; navegaciones SPA, documentos y assets se dejan pasar sin limpieza automatica de workers en cada carga.
- La Fase 3 agrega contratos provisionales en `src/services/contracts/menu.ts` y handlers MSW en `src/mocks/menu-handlers.ts`; el cliente sigue usando el `apiClient` central y TanStack Query invalida listados, detalles, categorías y estadísticas tras cada mutación.
- Los handlers de menú capturan errores internos del repositorio mock y devuelven JSON con estado `500`; así Axios conserva `response.data.message` y no convierte fallos de IndexedDB o migración en `Network Error`.
- El repositorio mock de menú usa `dbVersion = 2` para migrar bases antiguas que no tengan stores o índices esperados y cierra conexiones en `versionchange` para evitar bloqueos de IndexedDB durante recargas de Vite.
- Las eliminaciones permitidas de platos responden `204 No Content`; el cliente `deleteMenuItem` no intenta leer `response.data` para evitar errores en respuestas vacias.
- Las reglas mock bloquean categorías con platos y platos asociados a operaciones activas, preservando mensajes específicos de dominio en lugar de reemplazarlos por errores genéricos.
