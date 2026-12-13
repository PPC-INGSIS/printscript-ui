import {Box, Button, capitalize, MenuItem, TextField, Typography} from "@mui/material";
import {useState} from "react";
import {ModalWrapper} from "../common/ModalWrapper.tsx";
import {useGetFileTypes, useUpdateSnippetById} from "../../utils/queries.tsx";
import {queryClient} from "../../App.tsx";
import {useSnackbarContext} from "../../contexts/snackbarContext.tsx";
import {Snippet} from "../../utils/snippet.ts";

type EditSnippetModalProps = {
  snippet: Snippet
  onClose: () => void
}

export const EditSnippetModal = ({snippet, onClose}: EditSnippetModalProps) => {
  const [name, setName] = useState(snippet.name)
  const [description, setDescription] = useState(snippet.description)
  const [version, setVersion] = useState(snippet.version)
  const {data: fileTypes} = useGetFileTypes()
  const {createSnackbar} = useSnackbarContext()
  const versions = fileTypes?.find((f) => f.language === snippet.language)?.versions ?? []
  const {mutate: updateSnippet, isLoading} = useUpdateSnippetById({
    onSuccess: () => {
      queryClient.invalidateQueries(['snippet', snippet.id])
      queryClient.invalidateQueries(['lint', snippet.id])
      queryClient.invalidateQueries('listSnippets')
    },
  })

  // Va el código guardado, no el del editor: este modal cambia solo los datos
  const handleSave = () => updateSnippet(
      {
        id: snippet.id,
        updateSnippet: {name, description, version, language: snippet.language, content: snippet.content},
      },
      // Si falla (por ejemplo, el código no vale en la versión elegida) el modal queda abierto para corregir
      {onSuccess: onClose, onError: (error) => createSnackbar('error', error.message)},
  )

  return (
      <ModalWrapper open onClose={onClose} maxWidth={480}>
        <Typography id="modal-modal-title" variant={"h6"} fontWeight={600}>Editar datos</Typography>

        <TextField id="edit-snippet-name" label="Nombre" value={name} autoFocus
                   onChange={e => setName(e.target.value)}/>
        <TextField id="edit-snippet-description" label="Descripción" value={description} multiline minRows={2}
                   onChange={e => setDescription(e.target.value)}/>

        <Box sx={{display: 'flex', flexWrap: 'wrap', gap: 2}}>
          {/* Hoy hay un solo lenguaje: se muestra, pero no se elige */}
          <TextField label="Lenguaje" value={capitalize(snippet.language)} disabled sx={{flex: '1 1 200px'}}/>
          <TextField select id="edit-snippet-version" label="Versión" value={version} sx={{flex: '1 1 140px'}}
                     onChange={e => setVersion(e.target.value)}>
            {versions.map(v => (
                <MenuItem data-testid={`menu-option-version-${v}`} key={v} value={v}>{v}</MenuItem>
            ))}
          </TextField>
        </Box>

        <Box display={"flex"} justifyContent={"flex-end"} gap={1.5} mt={1}>
          <Button onClick={onClose} variant={"outlined"} disabled={isLoading}>Cancelar</Button>
          <Button variant={"contained"} onClick={handleSave}
                  disabled={!name.trim() || !description.trim() || !version || isLoading}>
            {isLoading ? "Guardando…" : "Guardar"}
          </Button>
        </Box>
      </ModalWrapper>
  )
}
