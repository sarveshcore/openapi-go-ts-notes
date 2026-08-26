// ABOUTME: Calls the Go notes API while deriving every request and response shape from OpenAPI.
// ABOUTME: Keeps transport behavior handwritten and leaves the generated schema as the type source of truth.
import type { components, paths } from "./schema";

export type Note = components["schemas"]["Note"];
export type NoteInput = components["schemas"]["NoteInput"];

type NoteList =
  paths["/notes"]["get"]["responses"][200]["content"]["application/json"];
type CreatedNote =
  paths["/notes"]["post"]["responses"][201]["content"]["application/json"];
type UpdatedNote =
  paths["/notes/{id}"]["put"]["responses"][200]["content"]["application/json"];

export interface NotesApi {
  list(): Promise<NoteList>;
  create(input: NoteInput): Promise<CreatedNote>;
  update(id: number, input: NoteInput): Promise<UpdatedNote>;
  remove(id: number): Promise<void>;
}

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function createNotesApi(
  baseUrl: string,
  fetcher: typeof fetch = globalThis.fetch,
): NotesApi {
  const apiRoot = baseUrl.replace(/\/$/, "");

  return {
    list: () => requestJSON<NoteList>(fetcher, `${apiRoot}/notes`),
    create: (input) =>
      requestJSON<CreatedNote>(fetcher, `${apiRoot}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      }),
    update: (id, input) =>
      requestJSON<UpdatedNote>(fetcher, `${apiRoot}/notes/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      }),
    remove: async (id) => {
      const response = await fetcher(`${apiRoot}/notes/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw await toApiError(response);
      }
    },
  };
}

async function requestJSON<T>(
  fetcher: typeof fetch,
  url: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetcher(url, init);
  if (!response.ok) {
    throw await toApiError(response);
  }
  return (await response.json()) as T;
}

async function toApiError(response: Response): Promise<ApiError> {
  let message = `Request failed with status ${response.status}.`;
  try {
    const body = (await response.json()) as { message?: unknown };
    if (typeof body.message === "string") {
      message = body.message;
    }
  } catch {
    // The status based message remains useful when the server returns no JSON body.
  }
  return new ApiError(message, response.status);
}
