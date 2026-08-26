// ABOUTME: Boots the Paper Notes browser interface against the local Go API.
// ABOUTME: Keeps environment configuration at the application boundary.
import "./style.css";

import { createNotesApp } from "./app";
import { createNotesApi } from "./api/notes";

const root = document.querySelector<HTMLElement>("#app");
if (!root) {
  throw new Error("Application root is missing.");
}

const baseUrl = import.meta.env.VITE_API_URL ?? "http://localhost:8080";
await createNotesApp(root, createNotesApi(baseUrl));

