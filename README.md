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
