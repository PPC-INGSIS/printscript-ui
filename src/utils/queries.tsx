import {useMutation, UseMutationResult, useQuery} from 'react-query';
import {CreateSnippet, LintViolation, PaginatedSnippets, Snippet, SnippetListFilters, UpdateSnippet} from './snippet.ts';
import {SnippetOperations} from "./snippetOperations.ts";
import {PaginatedUsers} from "./users.ts";
import {ApiSnippetOperations} from "./api/apiSnippetOperations.ts";
import {TestCase} from "../types/TestCase.ts";
import {FileType} from "../types/FileType.ts";
import {Rule} from "../types/Rule.ts";
import {useAuth0} from "@auth0/auth0-react";
import {useMemo} from "react";


export const useSnippetsOperations = () => {
  const {getAccessTokenSilently} = useAuth0()

  // Una sola instancia mientras no cambie la función del token
  return useMemo<SnippetOperations>(
      () => new ApiSnippetOperations(() => getAccessTokenSilently()),
      [getAccessTokenSilently]
  )
}

export const useGetSnippets = (page: number = 0, pageSize: number = 10, filters?: SnippetListFilters) => {
  const snippetOperations = useSnippetsOperations()

  return useQuery<PaginatedSnippets, Error>(['listSnippets', page,pageSize,filters], () => snippetOperations.listSnippetDescriptors(page, pageSize,filters));
};

export const useGetSnippetById = (id: string) => {
  const snippetOperations = useSnippetsOperations()

  return useQuery<Snippet | undefined, Error>(['snippet', id], () => snippetOperations.getSnippetById(id), {
    enabled: !!id, // This query will not execute until the id is provided
  });
};

export const useCreateSnippet = ({onSuccess}: {onSuccess: () => void}): UseMutationResult<Snippet, Error, CreateSnippet> => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<Snippet, Error, CreateSnippet>(createSnippet => snippetOperations.createSnippet(createSnippet), {onSuccess});
};

export const useUpdateSnippetById = ({onSuccess}: {onSuccess: () => void}): UseMutationResult<Snippet, Error, {
  id: string;
  updateSnippet: UpdateSnippet
}> => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<Snippet, Error, { id: string; updateSnippet: UpdateSnippet }>(
      ({id, updateSnippet}) => snippetOperations.updateSnippetById(id, updateSnippet),{
        onSuccess,
    }
  );
};

export const useGetUsers = (name: string = "", page: number = 0, pageSize: number = 10) => {
  const snippetOperations = useSnippetsOperations()

  return useQuery<PaginatedUsers, Error>(['users',name,page,pageSize], () => snippetOperations.getUserFriends(name,page, pageSize));
};

export const useShareSnippet = () => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<Snippet, Error, { snippetId: string; userId: string }>(
      ({snippetId, userId}) => snippetOperations.shareSnippet(snippetId, userId)
  );
};


// La clave lleva el snippet: sin él, los tests de un snippet quedarían en caché para el siguiente
// Cada cuánto se pregunta de nuevo mientras los tests corren. Un test tarda lo que tarda PrintScript en correrlo
const PENDING_REFETCH_MS = 2000

export const useGetTestCases = (snippetId: string) => {
  const snippetOperations = useSnippetsOperations()

  return useQuery<TestCase[] | undefined, Error>(
      ['testCases', snippetId],
      () => snippetOperations.getTestCases(snippetId),
      // Mientras los tests se están corriendo en segundo plano, se vuelve a preguntar: si no, el
      // modal se quedaba mostrando "corriendo" hasta cerrarlo y abrirlo de nuevo
      {refetchInterval: (testCases) => testCases?.some(t => t.pending) ? PENDING_REFETCH_MS : false},
  );
};


export const useGetLintViolations = (snippetId: string, enabled: boolean) => {
  const snippetOperations = useSnippetsOperations()

  return useQuery<LintViolation[], Error>(
      ['lint', snippetId],
      () => snippetOperations.getLintViolations(snippetId),
      {enabled},
  );
};


export const usePostTestCase =(snippetId: string) => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<TestCase, Error, Partial<TestCase>>(
      (tc) => snippetOperations.postTestCase(snippetId, tc)
  );
};


export const useRemoveTestCase = (snippetId: string) => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<string, Error, string>(
      (id) => snippetOperations.removeTestCase(snippetId, id)
  );
};

// Lo que devuelve correr un test: si pasó, lo que imprimió el snippet y lo que el test esperaba.
// `error` solo viene si el snippet se cortó antes de terminar
export type TestCaseResult = {
  passed: boolean
  outputs: string[]
  expected: string[]
  error?: string | null
}

export const useTestSnippet = (snippetId: string) => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<TestCaseResult, Error, Partial<TestCase>>(
      (tc) => snippetOperations.testSnippet(snippetId, tc)
  )
}



export const useGetFormatRules = () => {
  const snippetOperations = useSnippetsOperations()

  return useQuery<Rule[], Error>('formatRules', () => snippetOperations.getFormatRules());
}

export const useModifyFormatRules = ({onSuccess}: {onSuccess: () => void}) => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<Rule[], Error, Rule[]>(
      rule => snippetOperations.modifyFormatRule(rule),
      {onSuccess}
  );
}


export const useGetLintingRules = () => {
  const snippetOperations = useSnippetsOperations()

  return useQuery<Rule[], Error>('lintingRules', () => snippetOperations.getLintingRules());
}


export const useModifyLintingRules = ({onSuccess}: {onSuccess: () => void}) => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<Rule[], Error, Rule[]>(
      rule => snippetOperations.modifyLintingRule(rule),
      {onSuccess}
  );
}

export const useFormatSnippet = () => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<string, Error, { snippetId: string, content: string }>(
      ({snippetId, content}) => snippetOperations.formatSnippet(snippetId, content)
  );
}

// Una mutación y no una query: se pide al tocar Descargar, no al abrir el snippet
export const useGetOriginalContent = () => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<string, Error, string>(
      snippetId => snippetOperations.getOriginalContent(snippetId)
  );
}

export const useDeleteSnippet = ({onSuccess}: {onSuccess: () => void}) => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<string, Error, string>(
      id => snippetOperations.deleteSnippet(id),
      {
        onSuccess,
      }
  );
}


export const useGetFileTypes = () => {
  const snippetOperations = useSnippetsOperations()

  return useQuery<FileType[], Error>('fileTypes', () => snippetOperations.getFileTypes());
}