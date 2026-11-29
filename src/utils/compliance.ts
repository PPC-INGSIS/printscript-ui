import {ComplianceEnum} from "./snippet.ts";
import {tokens} from "../theme.ts";

// Cada estado usa el color de un tipo de token: string (bien), number (en curso), error (mal).
// Vive acá y no en la tabla porque también lo muestra el detalle del snippet
export const compliance: Record<ComplianceEnum, { label: string, color: string }> = {
  'compliant': {label: 'Cumple', color: tokens.string},
  'pending': {label: 'Pendiente', color: tokens.number},
  'not-compliant': {label: 'No cumple', color: tokens.error},
  'failed': {label: 'No se pudo validar', color: tokens.error},
};
