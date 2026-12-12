import {createContext, useContext} from 'react'

export type PaginationContextType = {
  page: number,
  page_size: number,
  count: number,
  handleGoToPage: (page: number) => void,
  handleChangePageSize: (page: number) => void,
  handleChangeCount: (page: number) => void,
}

export const defaultPagination = {
  page: 0,
  page_size: 10,
  count: 10
}

// @ts-expect-error el valor real lo pone PaginationProvider, que envuelve toda la app: nadie lee el null
export const PaginationContext = createContext<PaginationContextType>(null)

export const usePaginationContext = (): PaginationContextType => useContext(PaginationContext)
