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

## Arquitectura

- `src/features` contiene módulos funcionales.
- `src/services` encapsula API y contratos.
- `src/store` concentra el estado global.
- `src/tests` agrupa pruebas iniciales.

## Decisiones tecnicas

- Los tokens visuales se importan desde `src/index.css` para que las variables CSS esten disponibles desde el entry global.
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
- Las pruebas de Usuarios reinician MSW, Zustand, localStorage, timers y datos mock en cada caso. El debounce de busqueda no reinicia la pagina durante el montaje, evitando inestabilidad en paginacion.
- El frontend oculta y bloquea acciones para `manager` y roles no autorizados, pero la autorizacion definitiva debe validarse en backend antes de conectar endpoints reales.
- La correccion de comunicacion de Usuarios deja MSW activo por defecto en desarrollo salvo `VITE_USE_MOCK_API=false`. La causa raiz era que React se montaba sin iniciar el worker y Axios intentaba consultar `http://localhost:5000/api/users`, por lo que el navegador fallaba contra un backend inexistente.
- El login persiste "Recordarme" separado de la sesion: solo guarda `restaurant-system-remembered-email` y `restaurant-system-remember-login`; nunca guarda contrasenas. Los 401/403 esperados de `/api/auth/login` se manejan como respuestas de dominio para mostrar mensajes sin disparar errores tecnicos globales.
- La recuperacion mock de contrasena usa contratos provisionales en `src/services/contracts/auth.ts` y endpoints `POST /api/auth/forgot-password`, `POST /api/auth/verify-reset-code` y `POST /api/auth/reset-password`. Los codigos y reset tokens viven solo en el repositorio privado mock, se guardan con PBKDF2/salt, expiran a los 10 minutos, admiten cinco intentos y el `devResetCode` solo se devuelve en desarrollo con MSW habilitado.
- MSW no define handlers catch-all para rutas SPA: Vite y React Router resuelven documentos como `/login`, mientras MSW solo mockea `/api`.
- MSW usa un ciclo de vida simple en desarrollo: un unico `setupWorker`, una promesa singleton para `worker.start` y sin `unregister`, `registration.update` ni `worker.stop` durante arranque, logout o HMR.
- El Header ahora usa `src/routes/route-catalog.ts` para busqueda global y permisos; la campana consume un servicio mock de notificaciones y solo persiste ids leidos como preferencia local no sensible.
- MSW se registra con `serviceWorker.url=/mockServiceWorker.js` y `onUnhandledRequest` solo advierte para rutas `/api` no manejadas; navegaciones SPA, documentos y assets se dejan pasar sin limpieza automatica de workers en cada carga.
