import {
  alpha,
  Box,
  Button,
  InputBase,
  Menu,
  MenuItem,
  styled,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
  TextField
} from "@mui/material";
import {AddSnippetModal} from "./AddSnippetModal.tsx";
import {useRef, useState} from "react";
import {Add, Search} from "@mui/icons-material";
import {LoadingSnippetRow, SnippetRow} from "./SnippetRow.tsx";
import {
  ComplianceEnum,
  CreateSnippetWithLang,
  getFileLanguage,
  Snippet,
  SnippetListFilters
} from "../../utils/snippet.ts";
import {usePaginationContext} from "../../contexts/paginationContext.tsx";
import {useSnackbarContext} from "../../contexts/snackbarContext.tsx";
import {useGetFileTypes} from "../../utils/queries.tsx";
import {compliance} from "../../utils/compliance.ts";

type SortColumn = NonNullable<SnippetListFilters['sortBy']>

type SnippetTableProps = {
  handleClickSnippet: (id: string) => void;
  snippets?: Snippet[];
  loading: boolean;
  handleSearchSnippet: (snippetName: string) => void;
  filters: SnippetListFilters;
  handleChangeFilters: (changes: SnippetListFilters) => void;
}

export const SnippetTable = (props: SnippetTableProps) => {
  const {snippets, handleClickSnippet, loading,handleSearchSnippet, filters, handleChangeFilters} = props;
  const [addModalOpened, setAddModalOpened] = useState(false);
  const [popoverMenuOpened, setPopoverMenuOpened] = useState(false)
  const [snippet, setSnippet] = useState<CreateSnippetWithLang | undefined>()

  const popoverRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const {page, page_size: pageSize, count, handleChangePageSize, handleGoToPage} = usePaginationContext()
  const {createSnackbar} = useSnackbarContext()
  const {data: fileTypes} = useGetFileTypes();

  const handleLoadSnippet = async (target: EventTarget & HTMLInputElement) => {
    const files = target.files
    if (!files || !files.length) {
      createSnackbar('error',"Elegí al menos un archivo")
      return
    }
    const file = files[0]
    const splitName = file.name.split(".")
    const fileType = getFileLanguage(fileTypes ?? [], splitName.at(-1))
    if (!fileType) {
      createSnackbar('error', `El tipo de archivo ${splitName.at(-1)} no está soportado`)
      return
    }
    file.text().then((text) => {
      setSnippet({
        name: splitName[0],
        // El archivo no trae descripción ni versión: se eligen en el modal
        description: "",
        content: text,
        language: fileType.language,
        version: "",
        extension: fileType.extension
      })
    }).catch(e => {
      console.error(e)
    }).finally(() => {
      setAddModalOpened(true)
      target.value = ""
    })
  }

  function handleClickMenu() {
    setPopoverMenuOpened(false)
  }

  // Otro clic en la columna que ya ordena invierte el sentido
  const handleSort = (column: SortColumn) => handleChangeFilters({
    sortBy: column,
    sortDirection: filters.sortBy === column && filters.sortDirection === 'asc' ? 'desc' : 'asc',
  })

  const sortableHeader = (label: string, column: SortColumn) => (
      <HeaderCell sortDirection={filters.sortBy === column ? filters.sortDirection : false}>
        <TableSortLabel active={filters.sortBy === column}
                        direction={filters.sortBy === column ? filters.sortDirection : 'asc'}
                        onClick={() => handleSort(column)}>
          {label}
        </TableSortLabel>
      </HeaderCell>
  )

  return (
      <>
        <Box sx={{display: 'flex', flexWrap: 'wrap', gap: 2, justifyContent: 'space-between', alignItems: 'center'}}>
          <Box sx={{display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center'}}>
            <Box sx={{
              display: 'flex',
              alignItems: 'center',
              width: {xs: '100%', sm: 360},
              bgcolor: 'background.paper',
              border: 1,
              borderColor: 'divider',
              borderRadius: 1,
              '&:focus-within': {
                borderColor: 'primary.main',
                boxShadow: (theme) => `0 0 0 3px ${alpha(theme.palette.primary.main, 0.15)}`,
              },
            }}>
              <Search fontSize="small" sx={{ml: 1.5, color: 'text.secondary'}}/>
              <InputBase
                  sx={{ml: 1, flex: 1, py: 0.75}}
                  placeholder="Buscar snippets por nombre"
                  inputProps={{'aria-label': 'Buscar snippets por nombre'}}
                  onChange={e => handleSearchSnippet(e.target.value)}
              />
            </Box>
            {/* "Todos" es el valor vacío: displayEmpty y shrink hacen que se vea en vez de quedar el campo en blanco */}
            <TextField select size="small" label="Lenguaje" value={filters.language ?? ''} sx={{minWidth: 140}}
                       SelectProps={{displayEmpty: true}} InputLabelProps={{shrink: true}}
                       onChange={e => handleChangeFilters({language: e.target.value || undefined})}>
              <MenuItem value="">Todos</MenuItem>
              {fileTypes?.map(fileType => (
                  <MenuItem key={fileType.language} value={fileType.language}>{fileType.language}</MenuItem>
              ))}
            </TextField>
            <TextField select size="small" label="Validez" value={filters.compliance ?? ''} sx={{minWidth: 140}}
                       SelectProps={{displayEmpty: true}} InputLabelProps={{shrink: true}}
                       onChange={e => handleChangeFilters({compliance: (e.target.value || undefined) as ComplianceEnum | undefined})}>
              <MenuItem value="">Todas</MenuItem>
              {Object.entries(compliance).map(([value, {label}]) => (
                  <MenuItem key={value} value={value}>{label}</MenuItem>
              ))}
            </TextField>
            <TextField select size="small" label="Relación" value={filters.relation ?? ''} sx={{minWidth: 140}}
                       SelectProps={{displayEmpty: true}} InputLabelProps={{shrink: true}}
                       onChange={e => handleChangeFilters({relation: (e.target.value || undefined) as SnippetListFilters['relation']})}>
              <MenuItem value="">Todos</MenuItem>
              <MenuItem value="owned">Míos</MenuItem>
              <MenuItem value="shared">Compartidos conmigo</MenuItem>
            </TextField>
          </Box>
          <Button ref={popoverRef} variant="contained" startIcon={<Add/>}
                  onClick={() => setPopoverMenuOpened(true)}>
            Agregar snippet
          </Button>
        </Box>
        {/* En pantallas chicas la tabla se desplaza de costado en vez de romper el diseño */}
        <Box sx={{overflowX: 'auto'}}>
          <Table size="medium" sx={{borderSpacing: "0 8px", borderCollapse: "separate", minWidth: 640}}>
            <TableHead>
              <TableRow>
                {sortableHeader('Nombre', 'name')}
                {sortableHeader('Lenguaje', 'language')}
                <HeaderCell>Autor</HeaderCell>
                {sortableHeader('Validez', 'compliance')}
              </TableRow>
            </TableHead>
            <TableBody>{
              loading ? (
                  <>
                    {Array.from({length: 10}).map((_, index) => (
                        <LoadingSnippetRow key={index}/>
                    ))}
                  </>
              ) : (
                  <>
                    {
                        snippets && snippets.map((snippet) => (
                            <SnippetRow data-testid={"snippet-row"}
                                        onClick={() => handleClickSnippet(snippet.id)} key={snippet.id} snippet={snippet}/>
                        ))
                    }
                  </>
              )
            }
            </TableBody>
          </Table>
        </Box>
        <TablePagination component="div" count={count} page={page} rowsPerPage={pageSize}
                         onPageChange={(_, page) => handleGoToPage(page)}
                         onRowsPerPageChange={e => handleChangePageSize(Number(e.target.value))}/>
        {/* Solo se dibuja abierto: al cerrarlo se desmonta y su estado se descarta, así el próximo
            snippet arranca vacío (o con el archivo nuevo) y no con lo que quedó del anterior */}
        {addModalOpened && (
          <AddSnippetModal defaultSnippet={snippet} open
                           onClose={() => {
                             setAddModalOpened(false)
                             setSnippet(undefined)
                           }}/>
        )}
        <Menu anchorEl={popoverRef.current} open={popoverMenuOpened} onClick={handleClickMenu}>
          <MenuItem onClick={() => setAddModalOpened(true)}>Crear snippet</MenuItem>
          <MenuItem onClick={() => inputRef?.current?.click()}>Cargar desde un archivo</MenuItem>
        </Menu>
        <input hidden type={"file"} ref={inputRef} multiple={false} data-testid={"upload-file-input"}
               onChange={e => handleLoadSnippet(e?.target)}/>
      </>
  )
}


export const StyledTableCell = styled(TableCell)`
    border: 0;
    align-items: center;
`

const HeaderCell = styled(StyledTableCell)(({theme}) => ({
  paddingBottom: 0,
  color: theme.palette.text.secondary,
  fontSize: '0.8125rem',
  fontWeight: 600,
}))
