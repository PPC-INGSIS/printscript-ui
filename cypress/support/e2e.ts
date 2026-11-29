import './commands'
import {loginViaAuth0Ui} from "./auth-provider-commands/auth0";

Cypress.Commands.add('loginToAuth0', (username: string, password: string) => {
  const log = Cypress.log({
    displayName: 'AUTH0 LOGIN',
    message: [`🔐 Authenticating | ${username}`],
    autoEnd: false,
  })
  log.snapshot('before')

  // La sesión se guarda y se reusa entre tests: entrar por la pantalla de Auth0 en cada uno es lento
  cy.session(
      `auth0-${username}`,
      () => {
        loginViaAuth0Ui(username, password)
      },
      {
        // El token vive en memoria (no en localStorage), así que no hay nada que mirar ahí:
        // lo que se valida es que la app cargue sin mandar al login. Si no, la sesión se rehace
        validate: () => {
          cy.visit('/')
          cy.contains('button', 'Agregar snippet').should('be.visible')
        },
        cacheAcrossSpecs: true,
      }
  )
  log.snapshot('after')
  log.end()
})

// Los dos usuarios de prueba. Las credenciales se leen con cy.env y no viajan como variables del navegador
const CREDENTIALS = {
  ana: ['E2E_USERNAME', 'E2E_PASSWORD'],
  beto: ['E2E_OTHER_USERNAME', 'E2E_OTHER_PASSWORD'],
} as const

Cypress.Commands.add('loginAs', (user: 'ana' | 'beto') => {
  const [usernameKey, passwordKey] = CREDENTIALS[user]
  cy.env([usernameKey, passwordKey]).then((values) => {
    cy.loginToAuth0(values[usernameKey], values[passwordKey])
  })
})
