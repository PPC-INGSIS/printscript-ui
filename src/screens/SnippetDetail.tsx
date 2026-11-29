import {useEffect, useState} from "react";
import Editor from "react-simple-code-editor";
import {highlight, languages} from "prismjs";
import "prismjs/components/prism-clike";
import "prismjs/components/prism-javascript";
import "prismjs/themes/prism-okaidia.css";
import {Box, CircularProgress, IconButton, Tooltip, Typography} from "@mui/material";
import CloseIcon from '@mui/icons-material/Close';
import {
  useUpdateSnippetById
} from "../utils/queries.tsx";
import {useFormatSnippet, useGetSnippetById, useShareSnippet} from "../utils/queries.tsx";
import {Bòx} from "../components/snippet-table/SnippetBox.tsx";
import {BugReport, Delete, Download, Save, Share} from "@mui/icons-material";
import {ShareSnippetModal} from "../components/snippet-detail/ShareSnippetModal.tsx";
import {TestSnippetModal} from "../components/snippet-test/TestSnippetModal.tsx";
import {Snippet} from "../utils/snippet.ts";
import {User} from "../utils/users.ts";
import {SnippetExecution} from "./SnippetExecution.tsx";
import ReadMoreIcon from '@mui/icons-material/ReadMore';
import {queryClient} from "../App.tsx";
import {DeleteConfirmationModal} from "../components/snippet-detail/DeleteConfirmationModal.tsx";
import {useSnackbarContext} from "../contexts/snackbarContext.tsx";

type SnippetDetailProps = {
  id: string;
  handleCloseModal: () => void;
}

const DownloadButton = ({snippet}: { snippet?: Snippet }) => {
  if (!snippet) return null;
  const file = new Blob([snippet.content], {type: 'text/plain'});

  return (
    <Tooltip title={"Descargar"}>
      <IconButton sx={{
        cursor: "pointer"
      }}>
        <a download={`${snippet.name}.${snippet.extension}`} target="_blank"
           rel="noreferrer" href={URL.createObjectURL(file)} style={{
          textDecoration: "none",
          color: "inherit",
          display: 'flex',
          alignItems: 'center',
        }}>
          <Download/>
        </a>
      </IconButton>
    </Tooltip>
  )
}

export const SnippetDetail = (props: SnippetDetailProps) => {
  const {id, handleCloseModal} = props;
  const [code, setCode] = useState(
      ""
  );
  const [shareModalOppened, setShareModalOppened] = useState(false)
  const [deleteConfirmationModalOpen, setDeleteConfirmationModalOpen] = useState(false)
  const [testModalOpened, setTestModalOpened] = useState(false);

  const {data: snippet, isLoading} = useGetSnippetById(id);
  const {mutate: shareSnippet, isLoading: loadingShare} = useShareSnippet()
  const {mutate: formatSnippet, isLoading: isFormatLoading, data: formatSnippetData} = useFormatSnippet()
  const {mutate: updateSnippet, isLoading: isUpdateSnippetLoading} = useUpdateSnippetById({onSuccess: () => queryClient.invalidateQueries(['snippet', id])})
  const {createSnackbar} = useSnackbarContext()
  // Mientras no cargó, nada de acciones del dueño: es mejor que aparezcan un instante tarde que ofrecer algo que da 404
  const owned = snippet?.owned ?? false

  // El editor solo cambia el código: el resto de los datos viajan como están, porque el PUT los pide todos
  const saveChanges = () => {
    if (!snippet) return
    const {name, description, language, version} = snippet
    updateSnippet(
      {id, updateSnippet: {name, description, language, version, content: code}},
      {onError: (error) => createSnackbar('error', error.message)},
    )
  }

  useEffect(() => {
    if (snippet) {
      setCode(snippet.content);
    }
  }, [snippet]);

  useEffect(() => {
    if (formatSnippetData) {
      setCode(formatSnippetData)
    }
  }, [formatSnippetData])


  const handleShareSnippet = (user: User) =>
    shareSnippet({snippetId: id, userId: user.id}, {
      onSuccess: () => {
        setShareModalOppened(false)
        createSnackbar('success', `Compartido con ${user.name}`)
      },
      onError: (error) => createSnackbar('error', error.message),
    })

  return (
      <Box p={4} minWidth={'60vw'}>
        <Box width={'100%'} p={2} display={'flex'} justifyContent={'flex-end'}>
          <CloseIcon style={{cursor: "pointer"}} onClick={handleCloseModal}/>
        </Box>
        {
          isLoading ? (<>
            <Typography fontWeight={"bold"} mb={2} variant="h4">Cargando…</Typography>
            <CircularProgress/>
          </>) : <>
            <Typography variant="h4" fontWeight={"bold"}>{snippet?.name ?? "Snippet"}</Typography>
            {snippet && !owned && (
              <Typography variant="body2" color="text.secondary" mt={1}>
                {snippet.author} lo compartió con vos. Solo su dueño puede editarlo, compartirlo o borrarlo.
              </Typography>
            )}
            <Box display="flex" flexDirection="row" gap="8px" padding="8px">
              {owned && (
                <Tooltip title={"Compartir"}>
                  <IconButton onClick={() => setShareModalOppened(true)}>
                    <Share/>
                  </IconButton>
                </Tooltip>
              )}
              <Tooltip title={"Test"}>
                <IconButton onClick={() => setTestModalOpened(true)}>
                  <BugReport/>
                </IconButton>
              </Tooltip>
              <DownloadButton snippet={snippet}/>
              {owned && (<>
                <Tooltip title={"Formatear"}>
                  <IconButton onClick={() => formatSnippet(
                      {snippetId: id, content: code},
                      // Un código que el lenguaje no puede analizar no se formatea: se muestra el motivo
                      {onError: (error) => createSnackbar('error', error.message)},
                  )} disabled={isFormatLoading}>
                    <ReadMoreIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title={"Guardar cambios"}>
                  <IconButton color={"primary"} onClick={saveChanges} disabled={isUpdateSnippetLoading || snippet?.content === code} >
                    <Save />
                  </IconButton>
                </Tooltip>
                <Tooltip title={"Borrar"}>
                  <IconButton onClick={() => setDeleteConfirmationModalOpen(true)} >
                    <Delete color={"error"} />
                  </IconButton>
                </Tooltip>
              </>)}
            </Box>
            <Box display={"flex"} gap={2}>
              {/* minWidth 0: un hijo de flex no se achica por debajo de su línea más larga. Sin esto, una
                  línea sin espacios (miles de paréntesis) estiraba la caja y la página a cientos de miles de px */}
              <Bòx flex={1} minWidth={0} height={"fit-content"} overflow={"none"} minHeight={"500px"} bgcolor={'black'} color={'white'} code={code}>
                <Editor
                    value={code}
                    padding={10}
                    // Lo compartido se lee: si se pudiera escribir, el usuario editaría algo que no puede guardar
                    readOnly={!owned}
                    onValueChange={(code) => setCode(code)}
                    highlight={(code) => highlight(code, languages.js, "javascript")}
                    style={{
                      minHeight: "500px",
                      fontFamily: "monospace",
                      fontSize: 17,
                    }}
                />
              </Bòx>
            </Box>
            <Box pt={1} flex={1} marginTop={2}>
              <SnippetExecution snippetId={id} unsavedChanges={snippet !== undefined && snippet.content !== code}/>
            </Box>
          </>
        }
        <ShareSnippetModal loading={loadingShare || isLoading} open={shareModalOppened}
                           onClose={() => setShareModalOppened(false)}
                           onShare={handleShareSnippet} snippetName={snippet?.name ?? ""}/>
        <TestSnippetModal snippetId={id} snippetName={snippet?.name ?? ""} open={testModalOpened} onClose={() => setTestModalOpened(false)}/>
        <DeleteConfirmationModal open={deleteConfirmationModalOpen} onClose={() => setDeleteConfirmationModalOpen(false)} id={snippet?.id ?? ""} name={snippet?.name ?? ""} setCloseDetails={handleCloseModal} />
      </Box>
  );
}

