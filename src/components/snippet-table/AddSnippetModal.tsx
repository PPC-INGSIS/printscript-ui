import {
    Box,
    Button,
    capitalize,
    CircularProgress,
    IconButton,
    MenuItem,
    TextField,
    Tooltip,
    Typography
} from "@mui/material";
import {highlight, languages} from "prismjs";
import {useEffect, useState} from "react";
import Editor from "react-simple-code-editor";

import "prismjs/components/prism-clike";
import "prismjs/components/prism-javascript";
import "prismjs/themes/prism-okaidia.css";
import CloseIcon from "@mui/icons-material/Close";
import {CreateSnippet, CreateSnippetWithLang} from "../../utils/snippet.ts";
import {ModalWrapper} from "../common/ModalWrapper.tsx";
import {useCreateSnippet, useGetFileTypes} from "../../utils/queries.tsx";
import {queryClient} from "../../App.tsx";
import {useSnackbarContext} from "../../contexts/snackbarContext.tsx";
import {CodeWindow} from "../snippet-detail/CodeWindow.tsx";
import {fonts} from "../../theme.ts";

export const AddSnippetModal = ({open, onClose, defaultSnippet}: {
    open: boolean,
    onClose: () => void,
    defaultSnippet?: CreateSnippetWithLang
}) => {
    const [language, setLanguage] = useState(defaultSnippet?.language ?? "printscript");
    // Sin valor por defecto, como en la API: el usuario la elige siempre
    const [version, setVersion] = useState(defaultSnippet?.version ?? "");
    const [code, setCode] = useState(defaultSnippet?.content ?? "");
    const [snippetName, setSnippetName] = useState(defaultSnippet?.name ?? "")
    const [description, setDescription] = useState(defaultSnippet?.description ?? "")
    const {mutateAsync: createSnippet, isLoading: loadingSnippet} = useCreateSnippet({
        onSuccess: () => queryClient.invalidateQueries('listSnippets')
    })
    const {data: fileTypes} = useGetFileTypes();
    const {createSnackbar} = useSnackbarContext()
    const versions = fileTypes?.find((f) => f.language === language)?.versions ?? [];
    const extension = fileTypes?.find((f) => f.language === language)?.extension ?? "prs"

    // Qué falta para poder crearlo: con el botón deshabilitado y sin decir por qué, el usuario adivina
    const missing = [
        !snippetName && "nombre",
        !description && "descripción",
        !version && "versión",
        !code && "código",
    ].filter(Boolean)

    // Cada lenguaje tiene sus versiones: al cambiar de lenguaje, la versión elegida deja de valer
    const handleChangeLanguage = (newLanguage: string) => {
        setLanguage(newLanguage);
        setVersion("");
    }

    const handleCreateSnippet = async () => {
        const newSnippet: CreateSnippet = {
            name: snippetName,
            description: description,
            content: code,
            language: language,
            version: version,
            extension,
        }
        try {
            await createSnippet(newSnippet);
            onClose();
        } catch (error) {
            // El modal queda abierto para que el usuario corrija el código y vuelva a guardar
            createSnackbar('error', error instanceof Error ? error.message : "No se pudo crear el snippet")
        }
    }

    useEffect(() => {
        if (defaultSnippet) {
            setCode(defaultSnippet?.content)
            setLanguage(defaultSnippet?.language)
            setVersion(defaultSnippet?.version)
            setSnippetName(defaultSnippet?.name)
            setDescription(defaultSnippet?.description)
        }
    }, [defaultSnippet]);

    return (
        <ModalWrapper open={open} onClose={onClose} maxWidth={760}>
            <Box display="flex" alignItems="center" justifyContent="space-between" gap={2}>
                <Typography id="modal-modal-title" variant="h5" component="h2" fontWeight={600}>
                    Nuevo snippet
                </Typography>
                <Tooltip title="Cerrar">
                    <IconButton onClick={onClose} edge="end">
                        <CloseIcon/>
                    </IconButton>
                </Tooltip>
            </Box>

            <TextField id="name" label="Nombre" value={snippetName} autoFocus
                       onChange={e => setSnippetName(e.target.value)}/>
            <TextField id="description" label="Descripción" value={description} multiline minRows={2}
                       onChange={e => setDescription(e.target.value)}/>

            <Box sx={{display: 'flex', flexWrap: 'wrap', gap: 2}}>
                <TextField select id="demo-simple-select" label="Lenguaje" value={language} sx={{flex: '1 1 200px'}}
                           onChange={e => handleChangeLanguage(e.target.value)}>
                    {
                        fileTypes?.map(x => (
                            <MenuItem data-testid={`menu-option-${x.language}`} key={x.language}
                                      value={x.language}>{capitalize((x.language))}</MenuItem>
                        ))
                    }
                </TextField>
                {/* Sin valor por defecto, como en la API: qué existe depende de la versión (const e if, desde la 1.1) */}
                <TextField select id="version-select" label="Versión" value={version} sx={{flex: '1 1 140px'}}
                           onChange={e => setVersion(e.target.value)}>
                    {
                        versions.map(v => (
                            <MenuItem data-testid={`menu-option-version-${v}`} key={v} value={v}>{v}</MenuItem>
                        ))
                    }
                </TextField>
            </Box>

            {/* El mismo marco que en el detalle: lo que se escribe acá es lo que después se abre */}
            <CodeWindow title={`${snippetName || "sin-nombre"}.${extension}`}>
                <Box sx={{color: 'white', maxHeight: 420, overflow: 'auto'}}>
                    <Editor
                        value={code}
                        padding={16}
                        data-testid={"add-snippet-code-editor"}
                        placeholder={'println("Hola");'}
                        onValueChange={(code) => setCode(code)}
                        highlight={(code) => highlight(code, languages.js, 'javascript')}
                        style={{
                            minHeight: 240,
                            fontFamily: fonts.mono,
                            fontSize: 15,
                            lineHeight: 1.6,
                        }}
                    />
                </Box>
            </CodeWindow>

            <Box display="flex" justifyContent="flex-end" gap={1}>
                <Button onClick={onClose} color="inherit">Cancelar</Button>
                <Tooltip title={missing.length > 0 ? `Falta completar: ${missing.join(", ")}` : ""}>
                    {/* El span deja mostrar el tooltip aunque el botón esté deshabilitado */}
                    <span>
                        <Button variant="contained" onClick={handleCreateSnippet}
                                disabled={missing.length > 0 || loadingSnippet}
                                startIcon={loadingSnippet ? <CircularProgress size={18} color="inherit"/> : undefined}>
                            Crear snippet
                        </Button>
                    </span>
                </Tooltip>
            </Box>
        </ModalWrapper>
    )
}
