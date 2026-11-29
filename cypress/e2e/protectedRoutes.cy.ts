describe('Protected routes test', () => {
  // La app no tiene página de login propia: manda a la de Auth0, que es otro dominio
  const auth0 = () => `https://${Cypress.expose('E2E_AUTH0_DOMAIN')}`

  it('should redirect to login when accessing a protected route unauthenticated', () => {
    cy.visit('/')

    cy.origin(auth0(), () => {
      cy.url().should('include', '/login')
    })
  });

  it('should display login content', () => {
    cy.visit('/')

    cy.origin(auth0(), () => {
      cy.get('input#username').should('be.visible')
      cy.get('input#password').should('be.visible')
    })
  });

  it('should not redirect to login when the user is already authenticated', () => {
    cy.loginAs('ana')

    cy.visit('/')

    // Se queda en la app: la URL sigue siendo la de la UI y se ve la home
    cy.url().should('include', Cypress.config('baseUrl'))
    cy.contains('button', 'Agregar snippet').should('be.visible')
  });
})
