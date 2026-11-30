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
