// ABOUTME: Protects the typed browser request layer against incorrect HTTP methods, paths, bodies, and errors.
// ABOUTME: Exercises real request functions while substituting only the external network boundary.
import { describe, expect, it } from "vitest";

import { ApiError, createNotesApi } from "./notes";

describe("createNotesApi", () => {
  it("lists notes from the contract path", async () => {
    const { fetcher, requests } = recordingFetch([
      { id: 1, title: "Contract", content: "One source of truth" },
    ]);
    const api = createNotesApi("http://localhost:8080", fetcher);

    const notes = await api.list();

    expect(notes).toEqual([
      { id: 1, title: "Contract", content: "One source of truth" },
    ]);
    expect(requests).toEqual([
      { url: "http://localhost:8080/notes", method: "GET", body: undefined },
    ]);
  });

  it("creates a note with the contract body", async () => {
    const { fetcher, requests } = recordingFetch(
      { id: 2, title: "Generated", content: "No duplicate types" },
      201,
    );
    const api = createNotesApi("http://localhost:8080/", fetcher);

    const note = await api.create({
      title: "Generated",
      content: "No duplicate types",
    });

    expect(note.id).toBe(2);
    expect(requests).toEqual([
      {
        url: "http://localhost:8080/notes",
        method: "POST",
        body: '{"title":"Generated","content":"No duplicate types"}',
      },
    ]);
  });

  it("updates the selected note", async () => {
    const { fetcher, requests } = recordingFetch({
      id: 7,
      title: "Updated",
      content: "Current content",
    });
    const api = createNotesApi("http://localhost:8080", fetcher);

    await api.update(7, { title: "Updated", content: "Current content" });

    expect(requests).toEqual([
      {
        url: "http://localhost:8080/notes/7",
        method: "PUT",
        body: '{"title":"Updated","content":"Current content"}',
      },
    ]);
  });

  it("deletes the selected note", async () => {
    const { fetcher, requests } = recordingFetch(undefined, 204);
    const api = createNotesApi("http://localhost:8080", fetcher);

    await api.remove(3);

    expect(requests).toEqual([
      {
        url: "http://localhost:8080/notes/3",
        method: "DELETE",
        body: undefined,
      },
    ]);
  });

  it("surfaces the API error message and status", async () => {
    const { fetcher } = recordingFetch({ message: "Title is required." }, 400);
    const api = createNotesApi("http://localhost:8080", fetcher);

    const failure = api.create({ title: "", content: "No title" });

    await expect(failure).rejects.toEqual(
      new ApiError("Title is required.", 400),
    );
  });
});

type RecordedRequest = {
  url: string;
  method: string;
  body: string | undefined;
};

function recordingFetch(payload: unknown, status = 200): {
  fetcher: typeof fetch;
  requests: RecordedRequest[];
} {
  const requests: RecordedRequest[] = [];
  const fetcher = async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    requests.push({
      url: String(input),
      method: init?.method ?? "GET",
      body: typeof init?.body === "string" ? init.body : undefined,
    });
    const body = status === 204 ? null : JSON.stringify(payload);
    return new Response(body, {
      status,
      headers: body === null ? undefined : { "Content-Type": "application/json" },
    });
  };
  return { fetcher, requests };
}

