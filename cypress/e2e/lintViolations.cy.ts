import {setLintRule, uniqueName} from "../support/helpers";

// La descripción que da PrintScript es el nombre de la regla en la UI y el aria-label de su switch
const PRINTLN_RULE = 'println solo recibe una variable o un literal'

describe('Lint violations', () => {
  let name: string
  // Si el snippet sigue existiendo al terminar
  let pending: boolean

  // La regla se prende antes de crear el snippet: crear lintea en el momento con las reglas activas del
  // dueño, así que sale "No cumple" en la misma respuesta. Prenderla después dispararía el relinteo en
  // segundo plano, y el test tendría que esperar un tiempo que no controla
  beforeEach(() => {
    pending = false
    cy.loginAs('ana')
    setLintRule(PRINTLN_RULE, true)
  })

  // La regla se apaga aunque el test falle: si quedara prendida, cambiaría la validez de lo que creen
  // los demás tests
  afterEach(() => {
    cy.loginAs('ana')
    if (pending) {
      cy.openSnippet(name)
      cy.deleteOpenSnippet()
    }
    setLintRule(PRINTLN_RULE, false)
  })

  it('Shows the lint rules a snippet breaks', () => {
    name = uniqueName('linteo')
    // println con una expresión: es justo lo que la regla no permite
    cy.createSnippet(name, ['let x: number = 1;', 'println(x + 1);']).then(() => {
      pending = true
    })

    cy.intercept('GET', '**/snippets/*/lint').as('violations')
    cy.openSnippet(name)

    cy.wait('@violations').its('response.statusCode').should('eq', 200)
    cy.contains('No cumple').should('be.visible')
    // Cada violación dice la regla entre paréntesis, con la línea y la columna si las tiene
    cy.contains('(println-argument)').should('be.visible')
  })
})
