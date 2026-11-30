/**
 * Entra con usuario y contraseña por la pantalla de login de Auth0, como una persona.
 *
 * Es por la pantalla y no pidiendo el token directo a Auth0 (password grant) porque eso pediría
 * habilitar ese grant en la app de la UI solo para los tests, y abriría una forma de entrar que la
 * app real no usa.
 */
export function loginViaAuth0Ui(username: string, password: string) {
  // La app manda a Auth0 a quien no entró
  cy.visit('/')

  // Auth0 es otro dominio: lo que se hace ahí va dentro de cy.origin
  cy.origin(
      `https://${Cypress.expose('E2E_AUTH0_DOMAIN')}`,
      {args: {username, password}},
      ({username, password}) => {
        cy.get('input#username').type(username)
        cy.get('input#password').type(password, {log: false})
        cy.get('button[type=submit][name=action]').click()
      }
  )

  // De vuelta en la app: que se vea la home es la prueba de que entró
  cy.contains('button', 'Agregar snippet').should('be.visible')
}
