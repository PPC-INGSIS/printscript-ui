import {defineConfig} from "cypress";
import dotenv from 'dotenv'

// Las credenciales de los usuarios de prueba viven en el .env, que no se sube (ver README, "Cypress")
dotenv.config()

// Cypress 16 separa lo público de lo secreto. El dominio de Auth0 no es secreto (está en el Dockerfile de
// la UI): va en `expose` y se lee con Cypress.expose(). Usuarios y contraseñas van en `env` y se leen con
// cy.env(), que no los deja en el navegador ni en el log. Y solo estas: pasarle todo process.env le daría
// cualquier secreto de la terminal
const CREDENTIALS = ['E2E_USERNAME', 'E2E_PASSWORD', 'E2E_OTHER_USERNAME', 'E2E_OTHER_PASSWORD']

export default defineConfig({
  expose: {
    E2E_AUTH0_DOMAIN: process.env.E2E_AUTH0_DOMAIN,
  },
  e2e: {
    // Contra qué UI corren: dev por defecto en el .env, o la local con `npm run dev`
    baseUrl: process.env.E2E_BASE_URL ?? "http://localhost:5173",
    setupNodeEvents(_, config) {
      CREDENTIALS.forEach((name) => {
        config.env[name] = process.env[name]
      })
      return config
    },
    // Contra dev cada pedido pasa por nginx, Auth0, Snippets y PrintScript: 4 s (el default) a veces no alcanzan
    defaultCommandTimeout: 15000,
  },
});
