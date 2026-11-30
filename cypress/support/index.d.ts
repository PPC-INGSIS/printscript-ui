declare namespace Cypress {
  interface Chainable {
    /**
     * Entra con Auth0 por su pantalla de login y guarda la sesión para los tests siguientes.
     * @example cy.loginToAuth0('e2e-ana@snippet-searcher.test', password)
     */
    loginToAuth0(username: string, password: string): Chainable<void>

    /** Entra como uno de los dos usuarios de prueba del .env: ana (el dueño) o beto (con quien se comparte). */
    loginAs(user: 'ana' | 'beto'): Chainable<void>

    /** Crea un snippet PrintScript 1.1 desde el modal, y espera el 201 de la API. */
    createSnippet(name: string, lines: string[]): Chainable<void>

    /** Lo busca por nombre en la home y abre su detalle. */
    openSnippet(name: string): Chainable<void>

    /** Borra el snippet abierto, confirmando en el modal. */
    deleteOpenSnippet(): Chainable<void>

    /** Escribe al final del código en el editor del detalle. */
    typeInSnippetEditor(lines: string[]): Chainable<void>
  }
}
