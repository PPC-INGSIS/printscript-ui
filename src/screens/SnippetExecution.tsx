import {alpha, Box, Button, InputBase, Tooltip} from "@mui/material";
import {PlayArrowRounded, StopRounded} from "@mui/icons-material";
import {KeyboardEvent, useEffect, useRef, useState} from "react";
import {useAuth0} from "@auth0/auth0-react";
import {ConsoleLine, useInteractiveExecution} from "../hooks/useInteractiveExecution.ts";
import {fonts, syntax} from "../theme.ts";
import {CodeWindow, darkContained, windowBorder} from "../components/snippet-detail/CodeWindow.tsx";

type SnippetExecutionProps = {
  snippetId: string
  // Snippets ejecuta el código guardado: con cambios sin guardar, correr mostraría otra cosa que el editor
  unsavedChanges: boolean
}

// Solo dibuja: la conexión y su estado son de useInteractiveExecution
export const SnippetExecution = ({snippetId, unsavedChanges}: SnippetExecutionProps) => {
  const {getAccessTokenSilently} = useAuth0()
  const {lines, status, waitingInput, run, stop, sendInput} =
      useInteractiveExecution(snippetId, getAccessTokenSilently)
  const [input, setInput] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)
  const consoleRef = useRef<HTMLDivElement>(null)

  const active = status === "connecting" || status === "running"

  // Cuando el snippet pide un input, el foco va al campo: no hay que buscarlo con el mouse
  useEffect(() => {
    if (waitingInput) inputRef.current?.focus()
  }, [waitingInput])

  // La consola sigue a la última línea, como una terminal
  useEffect(() => {
    consoleRef.current?.scrollTo({top: consoleRef.current.scrollHeight})
  }, [lines])

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter" && waitingInput) {
      sendInput(input)
      setInput("")
    }
  }

  // Ejecutar o Detener, en la pestaña de la consola: actúan sobre lo que se ve abajo
  const actions = active ? (
      <Button onClick={stop} variant="contained" color="error" size="small" startIcon={<StopRounded/>}>
        Detener
      </Button>
  ) : (
      <Tooltip title={unsavedChanges ? "Guardá los cambios para ejecutarlos: Ejecutar usa el código guardado" : ""}>
        {/* El span deja mostrar el tooltip aunque el botón esté deshabilitado */}
        <span>
          <Button onClick={run} disabled={unsavedChanges} variant="contained" size="small" sx={darkContained}
                  startIcon={<PlayArrowRounded/>}>
            Ejecutar
          </Button>
        </span>
      </Tooltip>
  )

  return (
      <CodeWindow title="Consola" actions={actions}>
        <Box
            ref={consoleRef}
            role="log"
            aria-live="polite"
            sx={{
              color: syntax.punctuation,
              fontFamily: fonts.mono,
              fontSize: 14,
              lineHeight: 1.6,
              px: 2,
              py: 1.5,
              minHeight: 120,
              maxHeight: 280,
              overflowY: 'auto',
              whiteSpace: 'pre-wrap',
              overflowWrap: 'anywhere',
            }}
        >
          {lines.length === 0 ? (
              <Box component="span" sx={{color: syntax.comment}}>
                {status === "connecting" ? "Arrancando…" : "Tocá Ejecutar para correr el código guardado. Si lee un input, lo escribís abajo."}
              </Box>
          ) : lines.map((line, index) => <ConsoleRow key={index} line={line}/>)}
        </Box>

        {/* El input es la última línea de la consola, como el prompt de una terminal */}
        <InputBase
            inputRef={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={!waitingInput}
            placeholder={waitingInput ? "El snippet espera un input. Enter para mandarlo" : "Acá van los inputs cuando el snippet los pida"}
            fullWidth
            startAdornment={<Box component="span" sx={{color: syntax.string, mr: 1}}>{">"}</Box>}
            sx={{
              fontFamily: fonts.mono,
              fontSize: 14,
              color: syntax.caret,
              px: 2,
              py: 1,
              borderTop: windowBorder,
              '& input::placeholder': {color: syntax.comment, opacity: 1},
              '&.Mui-disabled input': {WebkitTextFillColor: syntax.comment},
              '&.Mui-focused': {bgcolor: alpha('#FFFFFF', 0.04)},
            }}
        />
      </CodeWindow>
  )
}

const ConsoleRow = ({line}: { line: ConsoleLine }) => {
  switch (line.kind) {
    case "input":
      return <Box sx={{color: syntax.string}}>{`> ${line.text}`}</Box>
    case "error":
      return <Box sx={{color: syntax.error}}>{line.text}</Box>
    case "info":
      return <Box sx={{color: syntax.comment}}>{line.text}</Box>
    default:
      return <Box>{line.text}</Box>
  }
}
