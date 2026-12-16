import {chooseVersion, typeCode, uniqueName} from "../support/helpers";

describe('Add snippet tests', () => {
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

  it('Can add snippets manually', () => {
    const name = uniqueName('manual')
    cy.intercept('POST', '**/snippets').as('postRequest')
    cy.visit('/')

    cy.contains('button', 'Agregar snippet').click()
    cy.contains('li', 'Crear snippet').click()
    cy.get('#name').type(name)
    cy.get('#description').type('Creado por un test e2e')
    chooseVersion('1.1')
    typeCode('add-snippet-code-editor', ['const snippet: string = "some snippet";', 'println(snippet);'])
    cy.contains('button', 'Crear snippet').click()

    // La respuesta del POST no trae el contenido (para eso está el GET del snippet): se mira lo que se mandó
    cy.wait('@postRequest').then(({request, response}) => {
      expect(response?.statusCode).to.eq(201)
      created = name
      expect(response?.body).to.include.keys('id', 'name', 'language')
      expect(request.body.content).to.contain('println(snippet);')
    })
    // Se lo busca por nombre: en la primera página puede no estar si el usuario ya tiene más de 10
    cy.get('input[aria-label="Buscar snippets por nombre"]').type(name)
    cy.contains('[data-testid="snippet-row"]', name).should('be.visible')
  })

  it('Can add snippets via file', () => {
    const name = uniqueName('archivo')
    // El tipo de archivo se reconoce con los lenguajes de la API: hay que esperar a que lleguen
    cy.intercept('GET', '**/languages').as('languages')
    cy.intercept('POST', '**/snippets').as('postRequest')
    cy.visit('/')
    cy.wait('@languages')

    cy.get('[data-testid="upload-file-input"]').selectFile('cypress/fixtures/example_ps.ps', {force: true})

    // El archivo trae el código; el nombre se cambia por uno único y faltan la descripción y la versión
    cy.get('#name').clear().type(name)
    cy.get('#description').type('Subido desde un archivo por un test e2e')
    chooseVersion('1.1')
    cy.contains('button', 'Crear snippet').click()

    // Lo que importa del archivo es que su contenido sea lo que se guardó
    cy.wait('@postRequest').then(({request, response}) => {
      expect(response?.statusCode).to.eq(201)
      created = name
      expect(request.body.content).to.contain('println(a + b);')
    })
  })

  it('Starts empty after creating a snippet', () => {
    const name = uniqueName('vacio')
    cy.intercept('POST', '**/snippets').as('postRequest')
    cy.visit('/')

    cy.contains('button', 'Agregar snippet').click()
    cy.contains('li', 'Crear snippet').click()
    cy.get('#name').type(name)
    cy.get('#description').type('Creado por un test e2e')
    chooseVersion('1.1')
    typeCode('add-snippet-code-editor', ['println("hola");'])
    cy.contains('button', 'Crear snippet').click()
    cy.wait('@postRequest').then(({response}) => {
      expect(response?.statusCode).to.eq(201)
      created = name
    })

    // Sin recargar la página: el modal nuevo no tiene que traer lo del snippet que se acaba de crear
    cy.contains('button', 'Agregar snippet').click()
    cy.contains('li', 'Crear snippet').click()
    cy.get('#name').should('have.value', '')
    cy.get('#description').should('have.value', '')
    cy.get('[data-testid="add-snippet-code-editor"] textarea').should('have.value', '')
  })
})
