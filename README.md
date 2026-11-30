# Printscript UI

This is a React project using Vite and Node.js 22. This README will guide you on how to set up and start the project locally.

## Prerequisites

Before you begin, ensure you have met the following requirements:

- You have installed Node.js 20 or later
- You have installed npm

## Getting Started

To get a local copy up and running, follow these steps:

### 1. Fork this Repository in your github account

### 2. Clone the Repository

```bash
git clone https://github.com/your-username/printscript-ui.git
```

###  3. Navigate to the Project Directory
```bash
cd printscript-ui
```

### 4. Install Dependencies
```bash
npm install
```

### 5. Start the Development Server

```bash
npm run dev
```

This will start the Vite development server. You can now open your browser and navigate to http://localhost:5173/ to see the application running.

## Build production version

To use this UI in production you should use an optimized and static version, this command will generate this version in `dist` directory:  

```bash
npm run build
```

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
- **Los elementos se buscan por lo que ve el usuario** (`cy.contains('button', 'Guardar')`) o por `data-testid`, nunca por clases `.css-…` de MUI, que cambian con cualquier cambio de estilo.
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

Si al pedir el token queda en un loop de 401:
* Cambiar el tipo de aplicación en Auth0 a "Regular Web Application"
* En Application Settings > Credentials > "Authentication Method", elegir "None"

## API

`src/utils/queries.tsx` usa `ApiSnippetOperations` (`src/utils/api/`), que le habla a Snippets por HTTP con el token de Auth0 (`Authorization: Bearer <token>`).

- Por ahora solo `createSnippet` va a la API. Las demás operaciones siguen con `FakeSnippetOperations` hasta que exista su endpoint, y cada ticket conecta la suya en `ApiSnippetOperations`. Por eso un snippet creado todavía no aparece en la tabla: listar sigue siendo falso.
- La UI le pide a `/api`, una ruta relativa. En la VM lo atiende nginx; con `npm run dev`, el proxy de Vite lo manda a `http://127.0.0.1:8080` y le saca el `/api`. Si Snippets corre en otro lado, poné `API_PROXY_TARGET` en el `.env`.
- Para probar en local hacen falta Snippets en el `8080` y PrintScript en el `8082`, con su base y Redis.
- Si la API responde 400, el modal de crear muestra los errores de PrintScript (línea, columna y motivo) y queda abierto para corregir.

## New Relic

`src/observability/newRelic.ts` arranca el agente de navegador de New Relic (paquete `@newrelic/browser-agent`) antes de montar React. Mide las cargas de página, los errores de JavaScript y las llamadas a `/api` vistas desde el navegador, y les agrega `traceparent` para unirlas con el agente de Snippets.

- La app de browser en New Relic es una sola para dev y prod (la imagen es la misma). Se separan por la URL de la página.
- Los valores son públicos y entran como build args (ver el `Dockerfile`): `VITE_NEW_RELIC_ACCOUNT_ID`, `VITE_NEW_RELIC_TRUST_KEY`, `VITE_NEW_RELIC_APPLICATION_ID` y `VITE_NEW_RELIC_BROWSER_KEY`. Salen del bloque *Copy/Paste JavaScript* de la app, en *Browser → snippet-searcher-ui → Application settings*.
- La browser key empieza con `NRJS-` y solo sirve para mandar datos de navegador. La license key de los agentes del backend es secreta y nunca va en la UI: todo lo que entra en el build lo puede leer cualquiera que abra la página.
- Si falta alguno de los cuatro valores, el agente no arranca. Con `npm run dev` y en el build del CI no se manda nada.

## Start working

1. Fork the Project
2. Do your magic

## Contributing

1. Create your Feature Branch in this repo (git checkout -b feature/AmazingFeature)
2. Commit your Changes (git commit -m 'Add some AmazingFeature')
3. Push to the Branch (git push origin feature/AmazingFeature)
4. Open a Pull Request

## Tasks

- [ ] Integrate Auth0 UI and private routes
- [ ] Integrate your endpoints to the UI (Create custom "SnippetOperations")
- [ ] Dockerize
- [ ] CI/CD
- [ ] Sockets*