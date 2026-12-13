import {chooseVersion, uniqueName} from "../support/helpers";

describe('Edit snippet data tests', () => {
  // El nombre vigente: si un test lo cambia, la limpieza tiene que buscarlo con el nuevo
  let name: string
  let pending: boolean

  // Cada test arranca con un snippet propio, recién creado y abierto.
  // Usa const, que existe desde la 1.1: así se puede probar el cambio a una versión donde no vale
  beforeEach(() => {
    name = uniqueName('editar')
    pending = false
    cy.loginAs('ana')
    cy.createSnippet(name, ['const x: number = 1;', 'println(x);']).then(() => {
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

  it('Can edit the name and description', () => {
    const newName = uniqueName('editado')
    const newDescription = 'Editado por un test e2e'
    cy.intercept('PUT', '**/snippets/*').as('save')

    cy.get('button[aria-label="Editar datos"]').click()
    cy.get('#edit-snippet-name').clear().type(newName)
    cy.get('#edit-snippet-description').clear().type(newDescription)
    // El del modal: el detalle también tiene un botón Guardar
    cy.get('[aria-labelledby="modal-modal-title"]').contains('button', 'Guardar').click()

    cy.wait('@save').then(({response}) => {
      expect(response?.statusCode).to.eq(200)
      name = newName
    })
    cy.get('[aria-labelledby="modal-modal-title"]').should('not.exist')
    cy.contains('h2', newName).should('be.visible')
    cy.contains(newDescription).should('be.visible')
  })

  it('Cannot save with an empty name', () => {
    cy.get('button[aria-label="Editar datos"]').click()
    cy.get('#edit-snippet-name').clear()

    cy.get('[aria-labelledby="modal-modal-title"]').contains('button', 'Guardar').should('be.disabled')
  })

  it('Rejects a version where the code is not valid', () => {
    cy.intercept('PUT', '**/snippets/*').as('save')

    cy.get('button[aria-label="Editar datos"]').click()
    chooseVersion('1.0')
    cy.get('[aria-labelledby="modal-modal-title"]').contains('button', 'Guardar').click()

    cy.wait('@save').its('response.statusCode').should('eq', 400)
    // El error sale en un snackbar, y el modal queda abierto para corregir
    cy.get('[role="alert"]').should('be.visible')
    cy.get('[aria-labelledby="modal-modal-title"]').should('be.visible')
  })

  it('Cannot edit the data with unsaved code changes', () => {
    cy.typeInSnippetEditor(['', 'println(x);'])

    cy.get('button[aria-label="Editar datos"]').should('be.disabled')
  })
})
