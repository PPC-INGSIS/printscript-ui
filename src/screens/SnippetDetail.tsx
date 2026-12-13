import {useEffect, useRef, useState} from "react";
import Editor from "react-simple-code-editor";
import {highlight, languages} from "prismjs";
import "prismjs/components/prism-clike";
import "prismjs/components/prism-javascript";
import "prismjs/themes/prism-okaidia.css";
import {alpha, Box, Button, IconButton, Skeleton, Tooltip, Typography} from "@mui/material";
import CloseIcon from '@mui/icons-material/Close';
import {
  useUpdateSnippetById
} from "../utils/queries.tsx";
import {useFormatSnippet, useGetLintViolations, useGetSnippetById, useShareSnippet} from "../utils/queries.tsx";
import {Bòx} from "../components/snippet-table/SnippetBox.tsx";
import {BugReport, DeleteOutline, EditOutlined, FormatAlignLeft, Share} from "@mui/icons-material";
import {ShareSnippetModal} from "../components/snippet-detail/ShareSnippetModal.tsx";
import {EditSnippetModal} from "../components/snippet-detail/EditSnippetModal.tsx";
import {TestSnippetModal} from "../components/snippet-test/TestSnippetModal.tsx";
import {Snippet} from "../utils/snippet.ts";
import {User} from "../utils/users.ts";
import {SnippetExecution} from "./SnippetExecution.tsx";
import {queryClient} from "../App.tsx";
import {DeleteConfirmationModal} from "../components/snippet-detail/DeleteConfirmationModal.tsx";
import {useSnackbarContext} from "../contexts/snackbarContext.tsx";
import {CodeWindow, darkContained, darkOutlined} from "../components/snippet-detail/CodeWindow.tsx";
import {compliance} from "../utils/compliance.ts";
import {DownloadMenu} from "../components/snippet-detail/DownloadMenu.tsx";
import {LintViolations} from "../components/snippet-detail/LintViolations.tsx";
import {fonts, syntax} from "../theme.ts";

type SnippetDetailProps = {
  id: string;
  handleCloseModal: () => void;
}

// El id del lenguaje viene en minúscula ("printscript"); para mostrarlo, con su nombre
const languageName = (language: string) => language === "printscript" ? "PrintScript" : language

// Lenguaje, versión y si cumple las reglas: lo que hace falta saber antes de tocar el código
const SnippetFacts = ({snippet}: { snippet: Snippet }) => {
  const {label, color} = compliance[snippet.compliance]
  return (
      <Box display="flex" flexWrap="wrap" alignItems="center" columnGap={2.5} rowGap={0.5} mt={0.5}>
        <Typography variant="body2" color="text.secondary">
          {languageName(snippet.language)} {snippet.version}
        </Typography>
        <Box display="flex" alignItems="center" gap={0.75}>
          <Box sx={{width: 8, height: 8, borderRadius: '50%', bgcolor: color}}/>
          <Typography variant="body2" sx={{color}} fontWeight={500}>{label}</Typography>
        </Box>
        {!snippet.owned && (
          <Typography variant="body2" color="text.secondary">De {snippet.author}</Typography>
        )}
      </Box>
  )
}

// Mientras carga, la forma de lo que va a aparecer: el ojo ya sabe dónde va a estar cada cosa, y no salta
const DetailSkeleton = () => {
  const line = {bgcolor: alpha('#FFFFFF', 0.08)}
  return (
      <Box display="flex" flexDirection="column" gap={3} aria-busy="true" aria-label="Cargando el snippet">
        <CodeWindow title={<Skeleton width={120} sx={line}/>}>
          <Box sx={{p: 2, minHeight: 320}}>
            {[70, 45, 60, 30].map((width, i) => (
              <Skeleton key={i} width={`${width}%`} sx={{...line, mb: 1}}/>
            ))}
          </Box>
        </CodeWindow>
        <CodeWindow title="Consola">
          <Box sx={{minHeight: 120}}/>
        </CodeWindow>
      </Box>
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
  const [editModalOpened, setEditModalOpened] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {data: snippet, isLoading} = useGetSnippetById(id);
  const {mutate: shareSnippet, isLoading: loadingShare} = useShareSnippet()
  const {mutate: formatSnippet, isLoading: isFormatLoading, data: formatSnippetData} = useFormatSnippet()
  const notCompliant = snippet?.compliance === 'not-compliant'
  const {data: lintViolations, error: lintError} = useGetLintViolations(id, notCompliant)
  const {mutate: updateSnippet, isLoading: isUpdateSnippetLoading} = useUpdateSnippetById({
    onSuccess: () => {
      queryClient.invalidateQueries(['snippet', id])
      queryClient.invalidateQueries(['lint', id])
    },
  })
  const {createSnackbar} = useSnackbarContext()
  // Mientras no cargó, nada de acciones del dueño: es mejor que aparezcan un instante tarde que ofrecer algo que da 404
  const owned = snippet?.owned ?? false
  const unsavedChanges = snippet !== undefined && snippet.content !== code

  // El editor solo cambia el código: el resto de los datos viajan como están, porque el PUT los pide todos
  const saveChanges = () => {
    if (!snippet) return
    const {name, description, language, version} = snippet
    updateSnippet(
      {id, updateSnippet: {name, description, language, version, content: code}},
      {onError: (error) => createSnackbar('error', error.message)},
    )
  }

  // El archivo solo reemplaza el código del editor: se guarda con "Guardar", como cualquier otro cambio
  const handleLoadFile = (target: EventTarget & HTMLInputElement) => {
    const file = target.files?.[0]
    if (!file || !snippet) return
    if (file.name.split(".").at(-1) !== snippet.extension) {
      createSnackbar('error', `El archivo tiene que ser .${snippet.extension}`)
    } else {
      file.text().then(setCode)
    }
    // Sin esto, elegir el mismo archivo otra vez no dispara onChange
    target.value = ""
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

  // Formatear y Guardar actúan sobre el código del editor: van en su pestaña, y solo para el dueño
  const editorActions = owned && (<>
    <Button variant="outlined" size="small" sx={darkOutlined} onClick={() => fileInputRef.current?.click()}>
      Cargar archivo
    </Button>
    <input hidden type={"file"} ref={fileInputRef} multiple={false} onChange={e => handleLoadFile(e.target)}/>
    <Button variant="outlined" size="small" startIcon={<FormatAlignLeft/>} sx={darkOutlined}
            disabled={isFormatLoading}
            onClick={() => formatSnippet(
                {snippetId: id, content: code},
                // Un código que el lenguaje no puede analizar no se formatea: se muestra el motivo
                {onError: (error) => createSnackbar('error', error.message)},
            )}>
      Formatear
    </Button>
    <Button variant="contained" size="small" sx={darkContained} onClick={saveChanges}
            disabled={isUpdateSnippetLoading || !unsavedChanges}>
      {isUpdateSnippetLoading ? "Guardando…" : unsavedChanges ? "Guardar" : "Guardado"}
    </Button>
  </>)

  return (
      // Ancho fijo con tope: con un porcentaje, en un monitor ancho las líneas quedaban larguísimas
      <Box sx={{width: 'min(960px, 100vw)', p: {xs: 2, sm: 4}, display: 'flex', flexDirection: 'column', gap: 3}}>
        <Box display="flex" alignItems="flex-start" justifyContent="space-between" gap={2}>
          <Box minWidth={0}>
            <Typography variant="h5" component="h2" fontWeight={600} sx={{overflowWrap: 'anywhere'}}>
              {isLoading ? <Skeleton width={240}/> : snippet?.name ?? "Snippet"}
            </Typography>
            {snippet?.description && (
              <Typography variant="body2" color="text.secondary" sx={{overflowWrap: 'anywhere', whiteSpace: 'pre-line'}}>
                {snippet.description}
              </Typography>
            )}
            {isLoading ? <Skeleton width={180}/> : snippet && <SnippetFacts snippet={snippet}/>}
          </Box>
          <Tooltip title="Cerrar">
            <IconButton onClick={handleCloseModal} edge="end">
              <CloseIcon/>
            </IconButton>
          </Tooltip>
        </Box>

        {isLoading ? <DetailSkeleton/> : <>
          {snippet && !owned && (
            <Typography variant="body2" color="text.secondary" mt={-1.5}>
              Solo su dueño puede editarlo, compartirlo o borrarlo.
            </Typography>
          )}

          <Box display="flex" flexDirection="column" gap={1}>
            {notCompliant && <LintViolations violations={lintViolations} error={lintError}/>}
            <CodeWindow
                title={<>
                  <Box component="span" sx={{overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'}}>
                    {snippet ? `${snippet.name}.${snippet.extension}` : ""}
                  </Box>
                  {/* Como en un editor: el punto avisa que lo que se ve no es lo que está guardado */}
                  {unsavedChanges && (
                    <Tooltip title="Cambios sin guardar">
                      <Box component="span" sx={{width: 8, height: 8, borderRadius: '50%', bgcolor: syntax.number, flexShrink: 0}}/>
                    </Tooltip>
                  )}
                </>}
                actions={editorActions}
            >
              {/* minWidth 0: un hijo de flex no se achica por debajo de su línea más larga. Sin esto, una
                  línea sin espacios (miles de paréntesis) estiraba la caja y la página a cientos de miles de px */}
              <Bòx minWidth={0} color={'white'} code={code}>
                <Editor
                    value={code}
                    padding={16}
                    // Lo compartido se lee: si se pudiera escribir, el usuario editaría algo que no puede guardar
                    readOnly={!owned}
                    onValueChange={(code) => setCode(code)}
                    highlight={(code) => highlight(code, languages.js, "javascript")}
                    style={{
                      minHeight: 320,
                      fontFamily: fonts.mono,
                      fontSize: 15,
                      lineHeight: 1.6,
                    }}
                />
              </Bòx>
            </CodeWindow>

            {/* Lo que no cambia el código va abajo y más liviano. Borrar, aparte: que no se toque sin querer */}
            {snippet && (
              <Box display="flex" flexWrap="wrap" alignItems="center" gap={0.5}>
                {owned && (
                  // Al guardar los datos el editor vuelve al código guardado: con cambios pendientes, se perderían
                  <Tooltip title={unsavedChanges ? "Guardá los cambios del código antes de editar los datos" : ""}>
                    {/* El span deja mostrar el tooltip aunque el botón esté deshabilitado */}
                    <span>
                      <Button startIcon={<EditOutlined/>} color="inherit" aria-label="Editar datos"
                              disabled={unsavedChanges} onClick={() => setEditModalOpened(true)}>
                        Editar datos
                      </Button>
                    </span>
                  </Tooltip>
                )}
                {owned && (
                  <Button startIcon={<Share/>} color="inherit" onClick={() => setShareModalOppened(true)}>
                    Compartir
                  </Button>
                )}
                <Button startIcon={<BugReport/>} color="inherit" onClick={() => setTestModalOpened(true)}>
                  Tests
                </Button>
                <DownloadMenu snippet={snippet}/>
                {owned && (
                  <Button startIcon={<DeleteOutline/>} color="error" sx={{ml: 'auto'}}
                          onClick={() => setDeleteConfirmationModalOpen(true)}>
                    Borrar
                  </Button>
                )}
              </Box>
            )}
          </Box>

          <SnippetExecution snippetId={id} unsavedChanges={unsavedChanges}/>
        </>}
        <ShareSnippetModal loading={loadingShare || isLoading} open={shareModalOppened}
                           onClose={() => setShareModalOppened(false)}
                           onShare={handleShareSnippet} snippetName={snippet?.name ?? ""}/>
        {editModalOpened && snippet && <EditSnippetModal snippet={snippet} onClose={() => setEditModalOpened(false)}/>}
        <TestSnippetModal snippetId={id} snippetName={snippet?.name ?? ""} open={testModalOpened} onClose={() => setTestModalOpened(false)}/>
        <DeleteConfirmationModal open={deleteConfirmationModalOpen} onClose={() => setDeleteConfirmationModalOpen(false)} id={snippet?.id ?? ""} name={snippet?.name ?? ""} setCloseDetails={handleCloseModal} />
      </Box>
  );
}
