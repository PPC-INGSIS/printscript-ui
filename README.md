# Printscript UI

La interfaz web de **Snippet Searcher**: crear, editar, compartir, probar y ejecutar snippets de PrintScript, y elegir las reglas de formateo y de linteo.

Es un fork del template de la cátedra (React, Vite y Material UI), conectado a nuestra API. No guarda nada: todo lo que muestra lo pide a Snippets por `/api`, con el token del usuario.

## Cómo llega a las VMs

La imagen se construye con el `Dockerfile` en dos etapas: Node compila la app y un nginx sirve los archivos estáticos. En la VM, el nginx de borde le pasa a este servicio todo lo que no es `/api/`.

Al mergear en `dev`, el workflow `Publish` publica la imagen en ghcr.io con el SHA del commit y actualiza `UI_TAG` en el `versiones.env` de [infraestructura](https://github.com/PPC-INGSIS/infraestructura), que la despliega en dev. Prod recibe la misma imagen con el release de infraestructura.

## Requisitos

- Node.js 22
- npm

## Correrla localmente

```bash
npm install
npm run dev
```

Queda en `http://localhost:5173`. Antes hay que crear el `.env` con los valores de Auth0 (ver [Auth0](#auth0)). Las llamadas a `/api` van al backend que diga `API_PROXY_TARGET` (ver [API](#api)).

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo, con recarga en caliente |
| `npm run build` | Chequea los tipos (`tsc`) y arma la versión de producción en `dist/` |
| `npm run lint` | ESLint, sin warnings permitidos. Lo corre el CI en cada PR |
| `npm run cypress` / `npm run e2e` | Los tests end-to-end (ver [Cypress](#cypress)) |

## Cypress

Los tests end-to-end (`cypress/e2e`) usan la app como una persona: un navegador de verdad, con login de Auth0, contra la UI y la API desplegadas. Corren **contra dev**, no contra prod: crean y borran snippets, y sirven para frenar un error antes del release.

### Antes de correrlos

1. Dos usuarios de prueba en Auth0 (`e2e-ana@snippet-searcher.test` y `e2e-beto@snippet-searcher.test`), que hayan entrado una vez a la app para tener el rol. El de compartir necesita los dos.
2. En el `.env` (no se sube):

```
E2E_BASE_URL=https://ppc-snippets-dev.duckdns.org
E2E_AUTH0_DOMAIN=dev-m32ysp7h6y2qyjn0.us.auth0.com
E2E_USERNAME=e2e-ana@snippet-searcher.test
E2E_PASSWORD=<contraseña>
E2E_OTHER_USERNAME=e2e-beto@snippet-searcher.test
E2E_OTHER_PASSWORD=<contraseña>
```

Para correrlos contra la UI local, `E2E_BASE_URL=http://localhost:5173` con `npm run dev` levantado.

### Correrlos

```bash
npm run cypress   # con la ventana de Cypress, para verlos paso a paso
npm run e2e       # en la terminal, todos de una
```

`npm run e2e` corre en el Chrome instalado, que es con el que se probaron. Con Cypress 13 y Node 26, el navegador que trae Cypress (Electron) se cerraba al abrir; desde la 16 eso no pasa, pero Chrome es lo más parecido a lo que usa una persona.

### Cómo están escritos

- **Cada test crea sus datos y los borra.** Los nombres empiezan con `e2e-` y llevan la hora: si uno falla a mitad de camino, lo que dejó se reconoce, y es del usuario de prueba, así que nadie más lo ve.
- **Los elementos se buscan por lo que ve el usuario** (`cy.contains('button', 'Guardar')`), por `data-testid` o por clases fijas de MUI (`.MuiDrawer-paper`), nunca por las clases generadas `.css-…`, que cambian con cualquier cambio de estilo.
- **El login es por la pantalla de Auth0** (`cy.origin`) y se guarda con `cy.session`, para no repetirlo en cada test.

## Auth0

La UI exige login: `App.tsx` envuelve la app con `withAuthenticationRequired`, y `main.tsx` le pide a Auth0 un token para la API de Snippet Searcher (`audience`), con los permisos `read:snippets` y `write:snippets`.

Los valores son públicos. La imagen de Docker los recibe como build args (ver el `Dockerfile`), así que la misma imagen sirve en todos los entornos. Para correr con `npm run dev`, crear un archivo `.env` (lo ignora git) con:

```
VITE_AUTH0_DOMAIN=dev-m32ysp7h6y2qyjn0.us.auth0.com
VITE_AUTH0_CLIENT_ID=G0kbDLuLToHgld18uycoHvq7sav3xMvp
VITE_AUTH0_AUDIENCE=https://snippet-searcher-api
```

`http://localhost:5173` está registrada en Auth0 como callback permitida, así que en local hay que usar ese puerto.

Las llamadas a la API llevan ese token: ver [API](#api).

## API

`src/utils/queries.tsx` usa `ApiSnippetOperations` (`src/utils/api/`), que le habla a Snippets por HTTP con el token de Auth0 (`Authorization: Bearer <token>`).

- Todas las operaciones van a la API. `FakeSnippetOperations` (`src/utils/mock/`) quedó del template y no se usa en la app.
- La UI le pide a `/api`, una ruta relativa. En la VM lo atiende nginx; con `npm run dev`, el proxy de Vite lo manda a `API_PROXY_TARGET` y le saca el `/api`. Mismo origen para el navegador, así que no hay CORS.
- Con `API_PROXY_TARGET=https://ppc-snippets-dev.duckdns.org/api` en el `.env`, la UI local usa el backend de dev: así se prueba un cambio de la UI sin levantar los servicios. Sin la variable, va a `http://127.0.0.1:8080`, un Snippets local (con PrintScript, Permisos, sus bases y Redis: ver el compose de infraestructura).
- Si la API responde 400, el modal de crear muestra los errores de PrintScript (línea, columna y motivo) y queda abierto para corregir.

## New Relic

`src/observability/newRelic.ts` arranca el agente de navegador de New Relic (paquete `@newrelic/browser-agent`) antes de montar React. Mide las cargas de página, los errores de JavaScript y las llamadas a `/api` vistas desde el navegador, y les agrega `traceparent` para unirlas con el agente de Snippets.

- La app de browser en New Relic es una sola para dev y prod (la imagen es la misma). Se separan por la URL de la página.
- Los valores son públicos y entran como build args (ver el `Dockerfile`): `VITE_NEW_RELIC_ACCOUNT_ID`, `VITE_NEW_RELIC_TRUST_KEY`, `VITE_NEW_RELIC_APPLICATION_ID` y `VITE_NEW_RELIC_BROWSER_KEY`. Salen del bloque *Copy/Paste JavaScript* de la app, en *Browser → snippet-searcher-ui → Application settings*.
- La browser key empieza con `NRJS-` y solo sirve para mandar datos de navegador. La license key de los agentes del backend es secreta y nunca va en la UI: todo lo que entra en el build lo puede leer cualquiera que abra la página.
- Si falta alguno de los cuatro valores, el agente no arranca. Con `npm run dev` y en el build del CI no se manda nada.
