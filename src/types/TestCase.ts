
// Cómo salió la última corrida en segundo plano de un test guardado (US 16). La escribe Snippets
// cuando cambia el snippet, no el botón "Correr test", que corre el formulario y no guarda nada
export type SavedTestResult = {
    passed: boolean;
    // Lo que imprimió: sin esto, de un test que falla solo se sabría que falló
    outputs: string[];
    // Solo si el snippet se cortó antes de terminar (pidió un input que el test no tenía, se pasó del límite)
    error?: string | null;
    ranAt: string;
};

export type TestCase = {
    id: string;
    name: string;
    input?: string[];
    output?: string[];
    // null si nunca corrió. No viene al crear un test: lo trae solo el listado
    result?: SavedTestResult | null;
    // Es del snippet, no del test: mientras es true, los tests se están volviendo a correr
    // y `result` puede ser de antes del último cambio
    pending?: boolean;
};
