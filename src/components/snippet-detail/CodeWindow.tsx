import {alpha, Box} from "@mui/material";
import {ReactNode} from "react";
import {fonts, syntax, tokens} from "../../theme.ts";

type CodeWindowProps = {
  // Lo que va en la pestaña: el nombre del archivo, o "Consola"
  title: ReactNode
  // Las acciones que actúan sobre lo de adentro, a la derecha de la pestaña
  actions?: ReactNode
  children: ReactNode
}

// El borde de la pestaña y del campo de input: blanco muy transparente, para que se lea sobre el fondo oscuro
export const windowBorder = `1px solid ${alpha('#FFFFFF', 0.08)}`

/**
 * El marco del editor y de la consola, como una ventana de editor de código.
 *
 * Usa el mismo azul oscuro de la barra de navegación y no negro puro, para que la pantalla se lea
 * como una sola pieza. Las acciones van en la pestaña porque actúan sobre lo que está adentro.
 */
export const CodeWindow = ({title, actions, children}: CodeWindowProps) => (
    <Box sx={{bgcolor: tokens.ink, borderRadius: 2, overflow: 'hidden'}}>
      <Box sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 1,
        px: 2,
        py: 1,
        minHeight: 52,
        borderBottom: windowBorder,
      }}>
        <Box sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          minWidth: 0,
          fontFamily: fonts.mono,
          fontSize: 14,
          color: syntax.punctuation,
        }}>
          {title}
        </Box>
        {actions && <Box sx={{display: 'flex', alignItems: 'center', gap: 1}}>{actions}</Box>}
      </Box>
      {children}
    </Box>
)

// Los botones sobre el fondo oscuro: los colores por defecto de Material UI están pensados para fondo blanco
export const darkOutlined = {
  color: syntax.keyword,
  borderColor: alpha(syntax.keyword, 0.4),
  '&:hover': {borderColor: syntax.keyword, bgcolor: alpha(syntax.keyword, 0.08)},
  '&.Mui-disabled': {color: alpha('#FFFFFF', 0.3), borderColor: alpha('#FFFFFF', 0.12)},
}

export const darkContained = {
  '&.Mui-disabled': {color: alpha('#FFFFFF', 0.4), bgcolor: alpha('#FFFFFF', 0.08)},
}
