import {withNavbar} from "../components/navbar/withNavbar.tsx";
import {SnippetTable} from "../components/snippet-table/SnippetTable.tsx";
import {useParams} from "react-router-dom";
import {useEffect, useState} from "react";
import {SnippetDetail} from "./SnippetDetail.tsx";
import {Drawer} from "@mui/material";
import {useGetSnippets} from "../utils/queries.tsx";
import {usePaginationContext} from "../contexts/paginationContext.tsx";
import useDebounce from "../hooks/useDebounce.ts";
import {SnippetListFilters} from "../utils/snippet.ts";

const HomeScreen = () => {
  const {id: paramsId} = useParams<{ id: string }>();
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<SnippetListFilters>({});
  const [snippetId, setSnippetId] = useState<string | null>(null)
  const {page, page_size, count, handleChangeCount, handleGoToPage} = usePaginationContext()
  const {data, isLoading} = useGetSnippets(page, page_size, filters)

  useEffect(() => {
    if (data && data.count != count) {
      handleChangeCount(data.count)
    }
  }, [count, data, handleChangeCount]);

  // Cambiar el orden no cambia cuántos snippets hay, así que no vuelve a la primera página
  const handleChangeFilters = (changes: SnippetListFilters) => {
    setFilters(prev => ({...prev, ...changes}))
    if (!('sortBy' in changes)) handleGoToPage(0)
  }


  useEffect(() => {
    if (paramsId) {
      setSnippetId(paramsId);
    }
  }, [paramsId]);

  const handleCloseModal = () => setSnippetId(null)

  // DeBounce Function
  // El debounce también corre al montar: sin la comparación, volvería a la página 0 cada vez
  useDebounce(() => {
        if (searchTerm !== (filters.snippetName ?? '')) {
          handleChangeFilters({snippetName: searchTerm})
        }
      }, [searchTerm], 800
  );

  const handleSearchSnippet = (snippetName: string) => {
    setSearchTerm(snippetName);
  };

  return (
      <>
        <SnippetTable loading={isLoading} handleClickSnippet={setSnippetId} snippets={data?.snippets}
                      handleSearchSnippet={handleSearchSnippet} filters={filters}
                      handleChangeFilters={handleChangeFilters}/>
        <Drawer open={!!snippetId} anchor={"right"} onClose={handleCloseModal}>
          {snippetId && <SnippetDetail handleCloseModal={handleCloseModal} id={snippetId}/>}
        </Drawer>
      </>
  )
}

export default withNavbar(HomeScreen);

