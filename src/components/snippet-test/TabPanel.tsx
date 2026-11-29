import {useState} from "react";
import {TestCase} from "../../types/TestCase.ts";
import {Autocomplete, Box, Button, Chip, TextField, Typography} from "@mui/material";
import {alpha} from "@mui/material/styles";
import {CheckCircleOutline, DeleteOutline, ErrorOutline, PlayArrowRounded} from "@mui/icons-material";
import {TestCaseResult, useTestSnippet} from "../../utils/queries.tsx";
import {useSnackbarContext} from "../../contexts/snackbarContext.tsx";
import {fonts} from "../../theme.ts";
import {statusOf} from "./TestStatus.tsx";

type TabPanelProps = {
    snippetId: string;
    index: number;
    value: number;
    test?: TestCase;
    setTestCase: (test: Partial<TestCase>) => void;
    removeTestCase?: (testIndex: string) => void;
}

export const TabPanel = ({snippetId, value, index, test: initialTest, setTestCase, removeTestCase}: TabPanelProps) => {
    const [testData, setTestData] = useState<Partial<TestCase>>(initialTest ?? {});

    const {mutate: testSnippet, data: result, reset, isLoading: isTesting} = useTestSnippet(snippetId);
    const {createSnackbar} = useSnackbarContext()

    // Un resultado viejo engaña: al cambiar el test se borra hasta que se vuelva a correr
    const edit = (changes: Partial<TestCase>) => {
        setTestData({...testData, ...changes})
        reset()
    }

    const run = () => testSnippet(testData, {onError: (error) => createSnackbar('error', error.message)})

    return (
        <div
            role="tabpanel"
            hidden={value !== index}
            id={`vertical-tabpanel-${index}`}
            aria-labelledby={`vertical-tab-${index}`}
            style={{minWidth: 0}}
        >
            {value === index && (
                <Box display="flex" flexDirection="column" gap={2.5}>
                    <TextField size="small" label="Nombre" value={testData.name ?? ""}
                               onChange={(e) => edit({name: e.target.value})}/>

                    <LinesField
                        label="Input"
                        helper="Lo que recibe cada readInput, en orden."
                        value={testData.input ?? []}
                        onChange={(input) => edit({input})}
                    />
                    <LinesField
                        label="Salida esperada"
                        helper="Una línea por cada println, en orden."
                        value={testData.output ?? []}
                        onChange={(output) => edit({output})}
                    />

                    <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
                        {testData.id && removeTestCase && (
                            <Button onClick={() => removeTestCase(testData.id ?? "")} color="error"
                                    startIcon={<DeleteOutline/>}>
                                Borrar
                            </Button>
                        )}
                        <Box flexGrow={1}/>
                        <Button disabled={!testData.name} onClick={() => setTestCase(testData)} variant="outlined">
                            Guardar
                        </Button>
                        <Button onClick={run} variant="contained" startIcon={<PlayArrowRounded/>} disabled={isTesting}>
                            {isTesting ? "Corriendo…" : "Correr test"}
                        </Button>
                    </Box>

                    {/* Lo que se acaba de correr a mano manda: es del formulario tal como está ahora */}
                    {result ? <TestResult result={result}/> : initialTest && <SavedResult test={initialTest}/>}
                </Box>
            )}
        </div>
    );
}

type LinesFieldProps = {
    label: string;
    helper: string;
    value: string[];
    onChange: (lines: string[]) => void;
}

// Cada chip es una línea. `autoSelect`: lo escrito se agrega también al salir del campo, no solo con Enter
const LinesField = ({label, helper, value, onChange}: LinesFieldProps) => (
    <Autocomplete
        multiple
        freeSolo
        autoSelect
        options={[]}
        value={value}
        onChange={(_, lines) => onChange(lines as string[])}
        renderTags={(lines: readonly string[], getTagProps) =>
            lines.map((line: string, index: number) => (
                <Chip size="small" variant="outlined" label={line} sx={{fontFamily: fonts.mono}}
                      {...getTagProps({index})} />
            ))
        }
        renderInput={(params) => (
            <TextField {...params} size="small" label={label}
                       helperText={`${helper} Enter o salir del campo agrega la línea.`}/>
        )}
    />
)

const TestResult = ({result}: { result: TestCaseResult }) => {
    if (result.passed) {
        return (
            <Box role="status" display="flex" alignItems="center" gap={1} color="success.main">
                <CheckCircleOutline fontSize="small"/>
                <Typography fontWeight={600}>Pasó: imprimió exactamente la salida esperada.</Typography>
            </Box>
        )
    }

    const rows = Math.max(result.expected.length, result.outputs.length)

    return (
        <Box role="status" display="flex" flexDirection="column" gap={1.5}>
            <Box display="flex" alignItems="center" gap={1} color="error.main">
                <ErrorOutline fontSize="small"/>
                <Typography fontWeight={600}>No pasó</Typography>
            </Box>
            {result.error && (
                <Typography variant="body2" color="error.main">El snippet se cortó: {result.error}</Typography>
            )}
            {/* Línea por línea, para ver dónde se separan. Las distintas van marcadas */}
            <Box component="table" sx={{
                borderCollapse: 'collapse',
                width: '100%',
                fontFamily: fonts.mono,
                fontSize: 13,
                '& th': {textAlign: 'left', fontFamily: 'inherit', fontWeight: 600, color: 'text.secondary', pb: 0.5},
                '& td': {py: 0.5, px: 1, borderTop: 1, borderColor: 'divider', overflowWrap: 'anywhere'},
            }}>
                <thead>
                <tr>
                    <th style={{width: 32}}>#</th>
                    <th>Esperado</th>
                    <th>Impreso</th>
                </tr>
                </thead>
                <tbody>
                {Array.from({length: rows}, (_, i) => {
                    const expected = result.expected[i]
                    const printed = result.outputs[i]
                    return (
                        <Box component="tr" key={i} sx={expected === printed ? undefined : {
                            backgroundColor: (theme) => alpha(theme.palette.error.main, 0.08),
                        }}>
                            <td>{i + 1}</td>
                            <td>{expected ?? <Missing/>}</td>
                            <td>{printed ?? <Missing/>}</td>
                        </Box>
                    )
                })}
                </tbody>
            </Box>
            {rows === 0 && (
                <Typography variant="body2" color="text.secondary">No se esperaba nada y no se imprimió nada.</Typography>
            )}
        </Box>
    )
}

// Cuándo corrió, en la hora de quien mira
const ranAtText = (iso: string) =>
    new Date(iso).toLocaleString('es-AR', {dateStyle: 'short', timeStyle: 'short'})

/**
 * El resultado de la corrida en segundo plano (US 16): los tests corren solos al guardar el snippet.
 *
 * Compara con la salida esperada **guardada**, no con la del formulario: la corrida fue con el test
 * guardado. Si el usuario está editando el test, "Correr test" es lo que prueba lo que escribió.
 */
const SavedResult = ({test}: { test: TestCase }) => {
    switch (statusOf(test)) {
        case 'running':
            return (
                <Typography variant="body2" color="text.secondary" role="status">
                    Se está corriendo con el código guardado. El resultado aparece acá solo.
                </Typography>
            )
        case 'never-ran':
            return (
                <Typography variant="body2" color="text.secondary">
                    Todavía no corrió. Corre solo cada vez que guardás el snippet; para probarlo ya, tocá Correr test.
                </Typography>
            )
        default: {
            const saved = test.result
            if (!saved) return null
            return (
                <Box display="flex" flexDirection="column" gap={1}>
                    <Typography variant="body2" color="text.secondary">
                        Última corrida automática, {ranAtText(saved.ranAt)}, con el test guardado:
                    </Typography>
                    <TestResult result={{...saved, expected: test.output ?? []}}/>
                </Box>
            )
        }
    }
}

const Missing = () => <Box component="span" color="text.disabled">sin línea</Box>
