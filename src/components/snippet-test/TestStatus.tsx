import {Box, CircularProgress, Tooltip} from "@mui/material";
import {CancelOutlined, CheckCircleOutline, RemoveCircleOutline} from "@mui/icons-material";
import {TestCase} from "../../types/TestCase.ts";

export type TestStatusKind = 'running' | 'never-ran' | 'passed' | 'failed'

/**
 * En qué quedó un test guardado según la corrida en segundo plano.
 *
 * "Corriendo" va primero: mientras el snippet tiene los tests pendientes, el resultado que haya es de
 * antes del último cambio, y mostrarlo como actual sería decir algo que puede ya no ser cierto.
 */
export const statusOf = (test: TestCase): TestStatusKind => {
  if (test.pending) return 'running'
  if (!test.result) return 'never-ran'
  return test.result.passed ? 'passed' : 'failed'
}

const labels: Record<TestStatusKind, string> = {
  'running': 'Corriendo con el código guardado',
  'never-ran': 'Todavía no corrió',
  'passed': 'Pasó',
  'failed': 'No pasó',
}

// El ícono de cada test en la lista. El texto va en el tooltip y en aria-label: el color solo no alcanza
export const TestStatusIcon = ({test}: { test: TestCase }) => {
  const status = statusOf(test)
  const label = labels[status]
  return (
      <Tooltip title={label}>
        <Box component="span" role="img" aria-label={label} sx={{display: 'inline-flex', flexShrink: 0}}>
          {status === 'running' && <CircularProgress size={16}/>}
          {status === 'never-ran' && <RemoveCircleOutline fontSize="small" sx={{color: 'text.disabled'}}/>}
          {status === 'passed' && <CheckCircleOutline fontSize="small" color="success"/>}
          {status === 'failed' && <CancelOutlined fontSize="small" color="error"/>}
        </Box>
      </Tooltip>
  )
}

// El resumen de arriba del modal: cuántos pasaron, o que se están corriendo
export const testsSummary = (tests: TestCase[]): string => {
  if (tests.some(t => t.pending)) return "Corriendo los tests con el código guardado…"
  const ran = tests.filter(t => t.result)
  const passed = ran.filter(t => t.result?.passed).length
  const neverRan = tests.length - ran.length
  const base = `${passed} de ${tests.length} ${tests.length === 1 ? "pasó" : "pasaron"}.`
  return neverRan > 0 ? `${base} ${neverRan} sin correr todavía.` : base
}
