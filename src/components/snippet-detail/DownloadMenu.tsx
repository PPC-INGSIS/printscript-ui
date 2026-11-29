import {useState} from "react";
import {Button, ListItemText, Menu, MenuItem} from "@mui/material";
import {Download} from "@mui/icons-material";
import {Snippet} from "../../utils/snippet.ts";
import {useGetOriginalContent} from "../../utils/queries.tsx";
import {useSnackbarContext} from "../../contexts/snackbarContext.tsx";

// Arma el archivo en el navegador y lo baja. El link se crea y se libera en el momento: si quedara
// en el render, cada render dejaba una URL de blob viva en memoria
const downloadText = (fileName: string, content: string) => {
  const url = URL.createObjectURL(new Blob([content], {type: 'text/plain'}))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}

/**
 * Descargar el snippet en sus dos versiones (US 13): la formateada, que es la que se ve, y la original,
 * que es lo que el usuario escribió.
 *
 * La formateada ya está en la pantalla. La original se pide recién al elegirla: la mayoría de las veces
 * nadie la baja, y pedirla al abrir cada snippet sería una llamada de más.
 */
export const DownloadMenu = ({snippet}: { snippet: Snippet }) => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const {mutate: getOriginal, isLoading} = useGetOriginalContent()
  const {createSnackbar} = useSnackbarContext()

  const close = () => setAnchor(null)

  const downloadFormatted = () => {
    close()
    downloadText(`${snippet.name}.${snippet.extension}`, snippet.content)
  }

  const downloadOriginal = () => {
    close()
    getOriginal(snippet.id, {
      onSuccess: content => downloadText(`${snippet.name}.original.${snippet.extension}`, content),
      onError: error => createSnackbar('error', error.message),
    })
  }

  return (<>
    <Button startIcon={<Download/>} color="inherit" disabled={isLoading} onClick={e => setAnchor(e.currentTarget)}
            aria-haspopup="menu" aria-expanded={anchor !== null}>
      {isLoading ? "Descargando…" : "Descargar"}
    </Button>
    <Menu anchorEl={anchor} open={anchor !== null} onClose={close}>
      <MenuItem onClick={downloadFormatted}>
        <ListItemText primary="Formateado" secondary="Como se ve en el editor, guardado"/>
      </MenuItem>
      <MenuItem onClick={downloadOriginal}>
        <ListItemText primary="Original" secondary="Como lo escribiste, sin formatear"/>
      </MenuItem>
    </Menu>
  </>)
}
