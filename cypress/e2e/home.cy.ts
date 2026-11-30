import {uniqueName} from "../support/helpers";

describe('Home', () => {
  // El que creó el test, para borrarlo al final aunque el test falle después de crearlo
  let created: string | undefined

  beforeEach(() => {
    created = undefined
    cy.loginAs('ana')
  })

  afterEach(() => {
    if (created) {
      cy.openSnippet(created)
      cy.deleteOpenSnippet()
    }
  })

  it('Renders home', () => {
    cy.visit('/')

    cy.contains('println("Snippets");').should('be.visible')
    cy.get('input[aria-label="Buscar snippets por nombre"]').should('be.visible')
    cy.contains('button', 'Agregar snippet').should('be.visible')
    cy.contains('th', 'Nombre').should('be.visible')
  })

  // El template pedía tener snippets cargados de antes: el test crea el suyo para no depender de dev
  it('Renders the first snippets', () => {
    const name = uniqueName('listado')
    cy.createSnippet(name, ['println(1);']).then(() => {
      created = name
    })

    cy.visit('/')
    // Una página: al menos el que se acaba de crear, y no más que el tamaño de página
    cy.get('[data-testid="snippet-row"]').its('length').should('be.within', 1, 10)
  })

  it('Can create snippet find snippets by name', () => {
    const name = uniqueName('busqueda')
    cy.createSnippet(name, ['println(1);']).then(() => {
      created = name
    })

    cy.visit('/')
    cy.get('input[aria-label="Buscar snippets por nombre"]').type(name)

    // Queda solo el buscado: el nombre es único
    cy.get('[data-testid="snippet-row"]').should('have.length', 1).and('contain', name)
  })
})
