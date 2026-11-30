import axios, {AxiosInstance} from "axios";
import autoBind from "auto-bind";
import {SnippetOperations} from "../snippetOperations.ts";
import {ComplianceEnum, CreateSnippet, LintViolation, PaginatedSnippets, Snippet, SnippetListFilters, UpdateSnippet} from "../snippet.ts";
import {PaginatedUsers} from "../users.ts";
import {paginationParams} from "../pagination.ts";
import {TestCase} from "../../types/TestCase.ts";
import type {TestCaseResult} from "../queries.tsx";
import {FileType} from "../../types/FileType.ts";
import {Rule} from "../../types/Rule.ts";

// Ruta relativa: en la VM la atiende nginx y con `npm run dev`, el proxy de Vite.
// Así la misma imagen sirve en dev y en prod.
const API_URL: string = import.meta.env.VITE_API_URL ?? "/api";

// Lo que devuelve POST /snippets
type SnippetResponse = {
    id: string;
    name: string;
    description: string;
    language: string;
    version: string;
    author: string;
    owned: boolean;
    // Si cumple las reglas de linteo de su dueño. Snippets lo calcula al crear, al editar y al cambiar las reglas
    compliance: ComplianceEnum;
}

// Lo que devuelve GET /snippets/{id} y PUT /snippets/{id}: lo mismo, más el contenido
type SnippetDetailResponse = SnippetResponse & {
    content: string;
}

// Lo que devuelve GET /snippets. Sin contenido: el listado no lo muestra
type PaginatedSnippetsResponse = {
    page: number;
    page_size: number;
    count: number;
    snippets: SnippetResponse[];
}

// Los tests cuelgan del snippet: /snippets/{id}/tests
const testsPath = (snippetId: string): string => `/snippets/${encodeURIComponent(snippetId)}/tests`

// Un error del código del usuario, como lo devuelve PrintScript. Sin posición cuando no hay una
// línea que señalar, como el código con demasiado anidamiento
type CodeError = { message: string; line: number | null; column: number | null }

// Snippets responde 400 con los errores de PrintScript o con un motivo, y 502 con un motivo.
// Algunos 400 y 502 vienen en formato Problem Details (RFC 9457), con el motivo en `detail`
type ApiErrorBody = {
    errors?: CodeError[];
    message?: string;
    detail?: string;
}

export class ApiSnippetOperations implements SnippetOperations {
    private readonly http: AxiosInstance

    // La extensión sale de /languages, que se pide una sola vez por sesión
    private languages?: Promise<FileType[]>

    // Ya no hay operaciones que caigan en los datos falsos: todas van a la API
    constructor(getAccessToken: () => Promise<string>) {
        this.http = axios.create({baseURL: API_URL})
        // Cada pedido lleva el token de Auth0: sin él, Snippets responde 401
        this.http.interceptors.request.use(async (config) => {
            config.headers.Authorization = `Bearer ${await getAccessToken()}`
            return config
        })
        autoBind(this)
    }

    async createSnippet(createSnippet: CreateSnippet): Promise<Snippet> {
        const {name, description, language, version, content} = createSnippet
        try {
            const {data} = await this.http.post<SnippetResponse>("/snippets", {name, description, language, version, content})
            // La API no devuelve todo lo que la UI muestra: el contenido y la extensión salen de lo que mandamos
            return {...createSnippet, ...data}
        } catch (error) {
            throw toError(error)
        }
    }

    async listSnippetDescriptors(page: number, pageSize: number, filters: SnippetListFilters = {}): Promise<PaginatedSnippets> {
        const query = Object.entries(filters)
            .map(([key, value]) => value ? `&${key}=${encodeURIComponent(value)}` : "")
            .join("")
        try {
            const {data} = await this.http.get<PaginatedSnippetsResponse>(`/snippets?${paginationParams(page, pageSize)}${query}`)
            const snippets = await Promise.all(data.snippets.map(snippet => this.toSnippet(snippet, "")))
            return {page: data.page, page_size: data.page_size, count: data.count, snippets}
        } catch (error) {
            throw toError(error)
        }
    }

    async getSnippetById(id: string): Promise<Snippet | undefined> {
        try {
            const {data} = await this.http.get<SnippetDetailResponse>(`/snippets/${encodeURIComponent(id)}`)
            return this.toSnippet(data, data.content)
        } catch (error) {
            // 404: no existe o no es tuyo. La firma ya tiene una forma de decir "no está"
            if (axios.isAxiosError(error) && error.response?.status === 404) return undefined
            throw toError(error)
        }
    }

    async updateSnippetById(id: string, updateSnippet: UpdateSnippet): Promise<Snippet> {
        const {name, description, language, version, content} = updateSnippet
        try {
            const {data} = await this.http.put<SnippetDetailResponse>(
                `/snippets/${encodeURIComponent(id)}`,
                {name, description, language, version, content},
            )
            return this.toSnippet(data, data.content)
        } catch (error) {
            throw toError(error)
        }
    }

    async getFileTypes(): Promise<FileType[]> {
        try {
            // Snippets responde con la forma de FileType: lenguaje, extensión y versiones
            const {data} = await this.http.get<FileType[]>("/languages")
            return data
        } catch (error) {
            // Sin olvidarse del fallo: el próximo pedido vuelve a intentar
            this.languages = undefined
            throw toError(error)
        }
    }

    private async toSnippet(snippet: SnippetResponse, content: string): Promise<Snippet> {
        this.languages ??= this.getFileTypes()
        const extension = (await this.languages.catch(() => [])).find(f => f.language === snippet.language)?.extension ?? ""
        return {...snippet, content, extension}
    }

    async getUserFriends(name: string = "", page: number = 0, pageSize: number = 10): Promise<PaginatedUsers> {
        try {
            // Snippets responde con la forma de PaginatedUsers: page arranca en 0 y page_size en snake_case
            const {data} = await this.http.get<PaginatedUsers>(
                `/users?name=${encodeURIComponent(name)}&${paginationParams(page, pageSize)}`,
            )
            return data
        } catch (error) {
            throw toError(error)
        }
    }

    async shareSnippet(snippetId: string, userId: string): Promise<Snippet> {
        try {
            const {data} = await this.http.post<SnippetResponse>(
                `/snippets/${encodeURIComponent(snippetId)}/share`,
                {userId},
            )
            // La respuesta no trae el contenido: quien lo necesite lo vuelve a pedir con getSnippetById
            return this.toSnippet(data, "")
        } catch (error) {
            throw toError(error)
        }
    }

    getFormatRules(): Promise<Rule[]> {
        return this.getRules("format")
    }

    getLintingRules(): Promise<Rule[]> {
        return this.getRules("lint")
    }

    // GET /snippets/{id}/tests devuelve los campos con los mismos nombres que TestCase
    async getTestCases(snippetId: string): Promise<TestCase[]> {
        try {
            const {data} = await this.http.get<TestCase[]>(testsPath(snippetId))
            return data
        } catch (error) {
            throw toError(error)
        }
    }

    async getLintViolations(snippetId: string): Promise<LintViolation[]> {
        try {
            const {data} = await this.http.get<{ violations: LintViolation[] }>(`/snippets/${encodeURIComponent(snippetId)}/lint`)
            return data.violations
        } catch (error) {
            throw toError(error)
        }
    }

    // Formatea lo que está en el editor, aunque no esté guardado, y no guarda nada: para eso está Guardar.
    // Usa la versión del snippet y las reglas de formateo de su dueño
    async formatSnippet(snippetId: string, content: string): Promise<string> {
        try {
            const {data} = await this.http.post<{ content: string }>(
                `/snippets/${encodeURIComponent(snippetId)}/format`,
                {content},
            )
            return data.content
        } catch (error) {
            throw toError(error)
        }
    }

    async getOriginalContent(snippetId: string): Promise<string> {
        try {
            const {data} = await this.http.get<{ content: string }>(`/snippets/${encodeURIComponent(snippetId)}/original`)
            return data.content
        } catch (error) {
            throw toError(error)
        }
    }

    // Sin id es un test nuevo (POST); con id, uno guardado que se edita (PUT)
    async postTestCase(snippetId: string, testCase: Partial<TestCase>): Promise<TestCase> {
        const {id, name, input, output} = testCase
        const body = {name, input: input ?? [], output: output ?? []}
        try {
            const {data} = id
                ? await this.http.put<TestCase>(`${testsPath(snippetId)}/${encodeURIComponent(id)}`, body)
                : await this.http.post<TestCase>(testsPath(snippetId), body)
            return data
        } catch (error) {
            throw toError(error)
        }
    }

    async removeTestCase(snippetId: string, id: string): Promise<string> {
        try {
            // 204 sin cuerpo: se devuelve el id, igual que deleteSnippet
            await this.http.delete(`${testsPath(snippetId)}/${encodeURIComponent(id)}`)
            return id
        } catch (error) {
            throw toError(error)
        }
    }

    async deleteSnippet(id: string): Promise<string> {
        try {
            // 204 sin cuerpo: se devuelve el id, que es lo que promete la firma
            await this.http.delete(`/snippets/${encodeURIComponent(id)}`)
            return id
        } catch (error) {
            throw toError(error)
        }
    }

    // Se manda el formulario tal como está, guardado o no: correr no guarda.
    // La respuesta de POST /snippets/{id}/tests/run tiene la misma forma que TestCaseResult
    async testSnippet(snippetId: string, testCase: Partial<TestCase>): Promise<TestCaseResult> {
        const {input, output} = testCase
        try {
            const {data} = await this.http.post<TestCaseResult>(`${testsPath(snippetId)}/run`, {
                input: input ?? [],
                output: output ?? [],
            })
            return data
        } catch (error) {
            throw toError(error)
        }
    }

    // Cambiar las reglas de linteo relintea todos tus snippets, y las de formateo los formatea: los
    // dos en segundo plano, así que la respuesta llega antes de que terminen
    modifyFormatRule(newRules: Rule[]): Promise<Rule[]> {
        return this.putRules("format", newRules)
    }

    modifyLintingRule(newRules: Rule[]): Promise<Rule[]> {
        return this.putRules("lint", newRules)
    }

    // GET /rules/{kind} devuelve los campos de Rule (más `since`, que la UI no usa)
    private async getRules(kind: RuleKind): Promise<Rule[]> {
        try {
            const {data} = await this.http.get<Rule[]>(`/rules/${kind}`)
            return data
        } catch (error) {
            throw toError(error)
        }
    }

    // Reemplazo total: la UI manda siempre la lista entera, y una regla que no viene vuelve a su default.
    // Solo lo que la API guarda: id, si está activa y su valor
    private async putRules(kind: RuleKind, rules: Rule[]): Promise<Rule[]> {
        const body = rules.map(({id, isActive, value}) => ({id, isActive, value: value ?? null}))
        try {
            const {data} = await this.http.put<Rule[]>(`/rules/${kind}`, body)
            return data
        } catch (error) {
            throw toError(error)
        }
    }
}

type RuleKind = "format" | "lint"

// Con posición: "Línea 1, columna 15: ...". Sin posición, solo el mensaje
const formatCodeError = (e: CodeError): string =>
    e.line == null ? e.message : `Línea ${e.line}, columna ${e.column}: ${e.message}`

// Convierte la respuesta de error de la API en un mensaje que se puede mostrar al usuario
const toError = (error: unknown): Error => {
    if (!axios.isAxiosError<ApiErrorBody>(error)) {
        return error instanceof Error ? error : new Error(String(error))
    }
    const body = error.response?.data
    if (body?.errors?.length) {
        return new Error(body.errors.map(formatCodeError).join("; "))
    }
    if (body?.message) {
        return new Error(body.message)
    }
    if (body?.detail) {
        return new Error(body.detail)
    }
    if (error.response?.status === 401) {
        return new Error("La sesión venció. Volvé a iniciar sesión.")
    }
    return new Error("No se pudo completar el pedido. Probá de nuevo.")
}