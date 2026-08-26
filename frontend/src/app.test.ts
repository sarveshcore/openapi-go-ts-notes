// ABOUTME: Exercises the notes webpage through real DOM interactions and visible outcomes.
// ABOUTME: Protects loading, creation, editing, deletion, and error feedback without mocking the UI.
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createNotesApp } from "./app";
import type { Note, NoteInput, NotesApi } from "./api/notes";

describe("createNotesApp", () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
  });

  it("renders notes returned by the API", async () => {
    const api = new MemoryNotesApi([
      { id: 1, title: "First note", content: "Visible on load" },
    ]);

    await createNotesApp(getRoot(), api);

    expect(document.querySelector("[data-note-id='1']")?.textContent).toContain(
      "First note",
    );
    expect(document.body.textContent).toContain("Visible on load");
  });

  it("creates a note from the form", async () => {
    const api = new MemoryNotesApi();
    await createNotesApp(getRoot(), api);

    setField("title", "Generated types");
    setField("content", "The contract supplied these shapes");
    submitForm();

    await vi.waitFor(() => {
      expect(document.body.textContent).toContain("Generated types");
      expect(document.body.textContent).toContain(
        "The contract supplied these shapes",
      );
    });
  });

  it("edits an existing note", async () => {
    const api = new MemoryNotesApi([
      { id: 4, title: "Draft", content: "Before" },
    ]);
    await createNotesApp(getRoot(), api);

    click("[data-note-id='4'] [data-action='edit']");
    setField("title", "Final note");
    setField("content", "After editing");
    submitForm();

    await vi.waitFor(() => {
      const note = document.querySelector("[data-note-id='4']");
      expect(note?.textContent).toContain("Final note");
      expect(note?.textContent).toContain("After editing");
    });
  });

  it("deletes an existing note", async () => {
    const api = new MemoryNotesApi([
      { id: 3, title: "Temporary", content: "Ready to remove" },
    ]);
    await createNotesApp(getRoot(), api);

    click("[data-note-id='3'] [data-action='delete']");

    await vi.waitFor(() => {
      expect(document.querySelector("[data-note-id='3']")).toBeNull();
      expect(document.body.textContent).toContain("Your page is ready");
    });
  });

  it("shows API failures in the status region", async () => {
    const api = new MemoryNotesApi();
    api.listError = new Error("Could not reach the notes service.");

    await createNotesApp(getRoot(), api);

    expect(document.querySelector("[role='status']")?.textContent).toBe(
      "Could not reach the notes service.",
    );
  });
});

class MemoryNotesApi implements NotesApi {
  listError?: Error;
  private notes: Note[];
  private nextID: number;

  constructor(notes: Note[] = []) {
    this.notes = [...notes];
    this.nextID = Math.max(0, ...notes.map((note) => note.id)) + 1;
  }

  async list(): Promise<Note[]> {
    if (this.listError) {
      throw this.listError;
    }
    return [...this.notes];
  }

  async create(input: NoteInput): Promise<Note> {
    const note = { id: this.nextID, ...input };
    this.nextID += 1;
    this.notes.push(note);
    return note;
  }

  async update(id: number, input: NoteInput): Promise<Note> {
    const note = { id, ...input };
    this.notes = this.notes.map((existing) =>
      existing.id === id ? note : existing,
    );
    return note;
  }

  async remove(id: number): Promise<void> {
    this.notes = this.notes.filter((note) => note.id !== id);
  }
}

function getRoot(): HTMLElement {
  const root = document.querySelector<HTMLElement>("#app");
  if (!root) {
    throw new Error("Test root is missing.");
  }
  return root;
}

function setField(name: string, value: string): void {
  const field = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(
    `[name='${name}']`,
  );
  if (!field) {
    throw new Error(`Field ${name} is missing.`);
  }
  field.value = value;
  field.dispatchEvent(new Event("input", { bubbles: true }));
}

function submitForm(): void {
  const form = document.querySelector<HTMLFormElement>("form");
  if (!form) {
    throw new Error("Form is missing.");
  }
  form.dispatchEvent(new SubmitEvent("submit", { bubbles: true, cancelable: true }));
}

function click(selector: string): void {
  const element = document.querySelector<HTMLElement>(selector);
  if (!element) {
    throw new Error(`Element ${selector} is missing.`);
  }
  element.click();
}

