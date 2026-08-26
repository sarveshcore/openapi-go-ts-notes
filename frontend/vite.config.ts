// ABOUTME: Configures Vite for the notes webpage and Vitest for browser behavior tests.
// ABOUTME: Keeps local API requests pointed at the independently running Go server.
import { defineConfig } from "vitest/config";

export default defineConfig({
  server: {
    port: 5173,
  },
  test: {
    environment: "jsdom",
  },
});
