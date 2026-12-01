import {chooseOption, uniqueName} from "../support/helpers";

describe('Snippet list filters', () => {
  // Los que creó el test, para borrarlos al final aunque el test falle después de crearlos
  let created: string[]

  beforeEach(() => {
    created = []
    cy.loginAs('ana')
  })

  afterEach(() => {
    created.forEach((name) => {
      cy.openSnippet(name)
      cy.deleteOpenSnippet()
    })
  })

  const create = (name: string) => {
    cy.createSnippet(name, ['println(1);']).then(() => {
      created.push(name)
    })
  }

  // Deja la tabla en un estado conocido: solo lo que coincide con el nombre, y ya cargado
  const search = (name: string) => {
    cy.visit('/')
    cy.get('input[aria-label="Buscar snippets por nombre"]').type(name)
    cy.contains('[data-testid="snippet-row"]', name).should('be.visible')
  }

  // Cambia un filtro y devuelve la respuesta del listado. Sin esperarla, un "no tiene que estar"
  // pasaría al instante, antes de que la tabla se actualice, aunque el filtro no ande
  const filterBy = (label: string, option: string | RegExp) => {
    cy.intercept({method: 'GET', pathname: '/api/snippets'}).as('list')
    chooseOption(label, option)
    return cy.wait('@list').its('response.body.snippets')
  }

  const namesOf = (snippets: { name: string }[]) => snippets.map((snippet) => snippet.name)

  it('Filters by relation', () => {
    const name = uniqueName('relacion')
    create(name)
    search(name)

    // Es de ana: entre los compartidos con ella no está
    filterBy('Relación', 'Compartidos conmigo').then((snippets) => {
      expect(namesOf(snippets)).not.to.include(name)
    })
    cy.contains('[data-testid="snippet-row"]', name).should('not.exist')

    filterBy('Relación', 'Míos')
    cy.contains('[data-testid="snippet-row"]', name).should('be.visible')
  })

  it('Filters by language and validity', () => {
    const name = uniqueName('validez')
    create(name)
    search(name)

    filterBy('Lenguaje', 'printscript')
    cy.contains('[data-testid="snippet-row"]', name).should('be.visible')

    // println(1) cumple cualquier regla de linteo: con un literal no hay nada que objetar.
    // Las expresiones regulares piden el texto exacto: "Cumple" está adentro de "No cumple"
    filterBy('Validez', /^No cumple$/).then((snippets) => {
      expect(namesOf(snippets)).not.to.include(name)
    })
    cy.contains('[data-testid="snippet-row"]', name).should('not.exist')

    filterBy('Validez', /^Cumple$/)
    cy.contains('[data-testid="snippet-row"]', name).should('be.visible')
  })

  it('Sorts by name', () => {
    const base = uniqueName('orden')
    create(`${base}-a`)
    create(`${base}-b`)
    // La búsqueda es por "contiene": con la base aparecen los dos y nada más
    search(base)

    const sortByName = () => {
      cy.intercept({method: 'GET', pathname: '/api/snippets'}).as('list')
      cy.contains('th', 'Nombre').find('.MuiTableSortLabel-root').click()
      cy.wait('@list')
    }

    // El primer clic ordena de la A a la Z, y el segundo invierte
    sortByName()
    cy.get('[data-testid="snippet-row"]').first().should('contain', `${base}-a`)
    sortByName()
    cy.get('[data-testid="snippet-row"]').first().should('contain', `${base}-b`)
  })
})
