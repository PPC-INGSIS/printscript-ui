/// <reference types="cypress" />
import {chooseVersion, typeCode} from "./helpers";

Cypress.Commands.add('createSnippet', (name: string, lines: string[]) => {
  cy.intercept('POST', '**/snippets').as('createSnippet')
  cy.visit('/')
  cy.contains('button', 'Agregar snippet').click()
  cy.contains('li', 'Crear snippet').click()

  cy.get('#name').type(name)
  cy.get('#description').type('Creado por un test e2e')
  chooseVersion('1.1')
  typeCode('add-snippet-code-editor', lines)
  cy.contains('button', 'Crear snippet').click()

  cy.wait('@createSnippet').its('response.statusCode').should('eq', 201)
})

Cypress.Commands.add('openSnippet', (name: string) => {
  cy.visit('/')
  cy.get('input[aria-label="Buscar snippets por nombre"]').type(name)
  cy.contains('[data-testid="snippet-row"]', name).click()
  // El nombre del archivo en la pestaña del editor: el detalle terminó de cargar
  cy.contains(`${name}.ps`).should('be.visible')
})

Cypress.Commands.add('deleteOpenSnippet', () => {
  cy.contains('button', 'Borrar').click()
  // El de la confirmación: el detalle también tiene un botón Borrar
  cy.get('[aria-labelledby="modal-modal-title"]').contains('button', 'Borrar').click()
})

// El editor del detalle se busca por la clase que le pone la librería del editor (react-simple-code-editor).
// No es una clase generada por MUI (.css-…): es fija, y no cambia con el estilo. Con el detalle abierto
// es el único editor en pantalla
Cypress.Commands.add('typeInSnippetEditor', (lines: string[]) => {
  cy.get('textarea.npm__react-simple-code-editor__textarea').type(lines.join('{enter}'))
})
