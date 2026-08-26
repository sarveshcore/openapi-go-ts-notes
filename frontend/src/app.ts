// ABOUTME: Renders the notes workspace and connects form interactions to the typed API layer.
// ABOUTME: Manages visible loading, empty, editing, success, and failure states in the browser.
import type { Note, NotesApi } from "./api/notes";

export async function createNotesApp(
  root: HTMLElement,
  api: NotesApi,
): Promise<void> {
  root.innerHTML = `
    <main class="workspace">
      <section class="intro" aria-labelledby="page-title">
        <p class="eyebrow">OpenAPI study</p>
        <h1 id="page-title">Paper notes</h1>
        <p class="lede">A small place to see one contract connect Go and TypeScript.</p>
      </section>

      <section class="composer" aria-labelledby="composer-title">
        <div class="section-heading">
          <div>
            <p class="section-number" aria-hidden="true">01</p>
            <h2 id="composer-title">Write something down</h2>
          </div>
          <button class="text-button" type="button" data-action="cancel" hidden>Cancel edit</button>
        </div>

        <form>
          <label>
            <span>Title</span>
            <input name="title" autocomplete="off" maxlength="120" required />
          </label>
          <label>
            <span>Note</span>
            <textarea name="content" rows="5"></textarea>
          </label>
          <button class="primary-button" type="submit">Add note</button>
        </form>
        <p class="status" role="status" aria-live="polite"></p>
      </section>

      <section class="collection" aria-labelledby="collection-title">
        <div class="section-heading">
          <div>
            <p class="section-number" aria-hidden="true">02</p>
            <h2 id="collection-title">Your collection</h2>
          </div>
          <p class="note-count" aria-live="polite"></p>
        </div>
        <div class="notes" aria-live="polite"></div>
      </section>
    </main>
  `;

  const form = requiredElement<HTMLFormElement>(root, "form");
  const titleField = requiredElement<HTMLInputElement>(root, "[name='title']");
  const contentField = requiredElement<HTMLTextAreaElement>(
    root,
    "[name='content']",
  );
  const submitButton = requiredElement<HTMLButtonElement>(
    root,
    "[type='submit']",
  );
  const cancelButton = requiredElement<HTMLButtonElement>(
    root,
    "[data-action='cancel']",
  );
  const notesElement = requiredElement<HTMLElement>(root, ".notes");
  const countElement = requiredElement<HTMLElement>(root, ".note-count");
  const statusElement = requiredElement<HTMLElement>(root, ".status");

  let notes: Note[] = [];
  let editingID: number | undefined;

  function setStatus(message: string, state = "ready"): void {
    statusElement.textContent = message;
    statusElement.dataset.state = state;
  }

  function resetForm(): void {
    editingID = undefined;
    form.reset();
    submitButton.textContent = "Add note";
    cancelButton.hidden = true;
  }

  function renderNotes(): void {
    notesElement.replaceChildren();
    countElement.textContent = `${notes.length} ${notes.length === 1 ? "note" : "notes"}`;

    if (notes.length === 0) {
      const emptyState = document.createElement("div");
      emptyState.className = "empty-state";
      const title = document.createElement("h3");
      title.textContent = "Your page is ready";
      const description = document.createElement("p");
      description.textContent = "Write the first note when an idea arrives.";
      emptyState.append(title, description);
      notesElement.append(emptyState);
      return;
    }

    for (const note of notes) {
      const article = document.createElement("article");
      article.className = "note-card";
      article.dataset.noteId = String(note.id);

      const index = document.createElement("p");
      index.className = "note-index";
      index.textContent = String(note.id).padStart(2, "0");

      const body = document.createElement("div");
      body.className = "note-body";
      const title = document.createElement("h3");
      title.textContent = note.title;
      const content = document.createElement("p");
      content.textContent = note.content || "No additional details.";
      body.append(title, content);

      const actions = document.createElement("div");
      actions.className = "note-actions";
      actions.append(
        actionButton("Edit", "edit"),
        actionButton("Delete", "delete"),
      );

      article.append(index, body, actions);
      notesElement.append(article);
    }
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const input = { title: titleField.value, content: contentField.value };
    submitButton.disabled = true;
    setStatus(editingID === undefined ? "Adding your note." : "Saving changes.");

    try {
      if (editingID === undefined) {
        const note = await api.create(input);
        notes = [...notes, note];
        setStatus("Note added.", "success");
      } else {
        const note = await api.update(editingID, input);
        notes = notes.map((current) => (current.id === note.id ? note : current));
        setStatus("Changes saved.", "success");
      }
      resetForm();
      renderNotes();
    } catch (error) {
      setStatus(errorMessage(error), "error");
    } finally {
      submitButton.disabled = false;
    }
  });

  cancelButton.addEventListener("click", () => {
    resetForm();
    setStatus("Edit cancelled.");
  });

  notesElement.addEventListener("click", async (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) {
      return;
    }
    const button = target.closest<HTMLButtonElement>("button[data-action]");
    const article = target.closest<HTMLElement>("[data-note-id]");
    if (!button || !article) {
      return;
    }
    const id = Number(article.dataset.noteId);
    const note = notes.find((current) => current.id === id);
    if (!note) {
      return;
    }

    if (button.dataset.action === "edit") {
      editingID = id;
      titleField.value = note.title;
      contentField.value = note.content;
      submitButton.textContent = "Save changes";
      cancelButton.hidden = false;
      titleField.focus();
      setStatus(`Editing ${note.title}.`);
      return;
    }

    if (button.dataset.action === "delete") {
      button.disabled = true;
      setStatus("Deleting note.");
      try {
        await api.remove(id);
        notes = notes.filter((current) => current.id !== id);
        if (editingID === id) {
          resetForm();
        }
        renderNotes();
        setStatus("Note deleted.", "success");
      } catch (error) {
        button.disabled = false;
        setStatus(errorMessage(error), "error");
      }
    }
  });

  setStatus("Gathering your notes.");
  try {
    notes = await api.list();
    renderNotes();
    setStatus("");
  } catch (error) {
    renderNotes();
    setStatus(errorMessage(error), "error");
  }
}

function actionButton(label: string, action: string): HTMLButtonElement {
  const button = document.createElement("button");
  button.className = "text-button";
  button.type = "button";
  button.dataset.action = action;
  button.textContent = label;
  return button;
}

function requiredElement<T extends Element>(
  root: HTMLElement,
  selector: string,
): T {
  const element = root.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Required element ${selector} is missing.`);
  }
  return element;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

