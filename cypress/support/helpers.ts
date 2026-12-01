// Funciones para los specs. Van aparte de commands.ts porque ese archivo registra comandos: si un spec
// lo importara, los registraría por segunda vez

// Un nombre distinto en cada corrida: los tests no dependen de lo que haya en dev ni se pisan entre sí.
// Empieza con "e2e-" para reconocer lo que quedó de un test que falló a mitad de camino
export const uniqueName = (prefix: string) => `e2e-${prefix}-${Date.now()}`


// El editor es un textarea dentro del contenedor que lleva el data-testid. Las líneas van con {enter}
export const typeCode = (editorTestId: string, lines: string[]) =>
    cy.get(`[data-testid="${editorTestId}"] textarea`).type(lines.join('{enter}'))

// Elige la versión en el select de MUI: el desplegable se abre desde el elemento con aria-haspopup
export const chooseVersion = (version: string) => {
  cy.contains('label', 'Versión').parent().find('[aria-haspopup="listbox"]').click()
  cy.get(`[data-testid="menu-option-version-${version}"]`).click()
}

// Elige una opción en un select de MUI por el texto de su label. Las opciones no están adentro del
// select: MUI las dibuja aparte (un portal), por eso se buscan en toda la página.
// Con una expresión regular se puede pedir el texto exacto ("Cumple" y no "No cumple")
export const chooseOption = (label: string, option: string | RegExp) => {
  cy.contains('label', label).parent().find('[aria-haspopup="listbox"]').click()
  cy.contains('[role="option"]', option).click()
}

// Prende o apaga una regla de linteo de quien está logueado, desde la pantalla de Reglas.
// Si ya está como se pide, no guarda nada: el PUT relintearía todos sus snippets sin necesidad
export const setLintRule = (ruleName: string, active: boolean) => {
  cy.intercept('GET', '**/rules/lint').as('lintRules')
  cy.visit('/rules')
  cy.wait('@lintRules')

  cy.get(`input[aria-label="${ruleName}"]`).then(($switch) => {
    if ($switch.is(':checked') === active) return
    cy.intercept('PUT', '**/rules/lint').as('saveLintRules')
    cy.wrap($switch).click({force: true})
    // El botón de la tarjeta de linteo: la de formato tiene otro Guardar
    cy.contains('h2', 'Linteo').closest('.MuiPaper-root').contains('button', 'Guardar').click()
    cy.wait('@saveLintRules').its('response.statusCode').should('eq', 200)
  })
}
