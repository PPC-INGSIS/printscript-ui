import {Box, Typography} from "@mui/material";
import {LintViolation} from "../../utils/snippet.ts";

type LintViolationsProps = {
  violations?: LintViolation[]
  error: Error | null
}

const formatViolation = ({rule, message, line, column}: LintViolation): string =>
    line == null ? `${message} (${rule})` : `Línea ${line}, columna ${column}: ${message} (${rule})`

export const LintViolations = ({violations, error}: LintViolationsProps) => {
  if (error) return <Typography variant="body2" color="error">{error.message}</Typography>
  if (!violations) return null
  return (
      <Box>
        {violations.map((violation, i) => (
          <Typography key={i} variant="body2" color="error">{formatViolation(violation)}</Typography>
        ))}
      </Box>
  )
}
