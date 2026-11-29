import {uniqueName} from "../support/helpers";

describe('Snippet detail tests', () => {
  let name: string
  // Si el snippet sigue existiendo al terminar: el test de borrar lo borra él mismo
  let pending: boolean

  // Cada test arranca con un snippet propio, recién creado y abierto
  beforeEach(() => {
    name = uniqueName('detalle')
    pending = false
    cy.loginAs('ana')
    cy.createSnippet(name, ['let x: number = 20;', 'println(x);']).then(() => {
      pending = true
    })
    cy.openSnippet(name)
  })

  // Lo borra su dueño, aunque el test haya fallado a mitad de camino
  afterEach(() => {
    if (pending) {
      cy.loginAs('ana')
      cy.openSnippet(name)
      cy.deleteOpenSnippet()
    }
  })

  it('Can share a snippet', () => {
    cy.contains('button', 'Compartir').click()
    cy.get('[aria-labelledby="modal-modal-title"] input').type('e2e-beto')
    // La lista de opciones no está adentro del modal: MUI la dibuja aparte (un portal) para que no
    // la recorte el borde del modal. Por eso se busca en toda la página y no con within()
    cy.contains('[role="option"]', 'e2e-beto').click()
    cy.get('[aria-labelledby="modal-modal-title"]').contains('button', 'Compartir').click()
    cy.contains('Compartido con').should('be.visible')

    // Lo que importa es que el otro lo vea: se entra como él y se lo busca
    cy.loginAs('beto')
    cy.openSnippet(name)
    cy.contains('Solo su dueño puede editarlo').should('be.visible')

  })

  it('Can run snippets', () => {
    cy.contains('button', 'Ejecutar').click()
    cy.get('[role="log"]').should('contain', '20')
  })

  it('Can format snippets', () => {
    cy.intercept('POST', '**/snippets/*/format').as('format')

    cy.contains('button', 'Formatear').click()

    cy.wait('@format').its('response.statusCode').should('eq', 200)
  })

  it('Can save snippets', () => {
    cy.intercept('PUT', '**/snippets/*').as('save')

    cy.typeInSnippetEditor(['', 'println(x);'])
    cy.contains('button', 'Guardar').click()

    cy.wait('@save').its('response.statusCode').should('eq', 200)
    cy.contains('button', 'Guardado').should('be.visible')
  })

  it('Can delete snippets', () => {
    cy.intercept('DELETE', '**/snippets/*').as('delete')

    // En un .then: los comandos de Cypress se encolan, y una asignación suelta correría antes de borrar
    cy.deleteOpenSnippet().then(() => {
      pending = false
    })

    cy.wait('@delete').its('response.statusCode').should('be.oneOf', [200, 204])
    cy.visit('/')
    cy.get('input[aria-label="Buscar snippets por nombre"]').type(name)
    cy.contains('[data-testid="snippet-row"]', name).should('not.exist')
  })
})
