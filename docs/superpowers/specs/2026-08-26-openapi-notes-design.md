<!-- ABOUTME: Defines the architecture and behavior of the OpenAPI notes exercise. -->
<!-- ABOUTME: Keeps the Go server, API contract, generated TypeScript types, and browser UI aligned. -->

# OpenAPI Notes Design

## Goal

Build a small notes application that demonstrates OpenAPI as the language neutral contract between a Go HTTP backend and a TypeScript browser frontend.

## Architecture

The repository contains three focused areas. `api/openapi.yaml` is the source of truth for the HTTP interface. `backend` implements that interface with Go's standard HTTP library and an in-memory store. `frontend` generates TypeScript declarations from the contract with `openapi-typescript`, then uses those declarations in a handwritten request layer and a vanilla TypeScript interface.

The browser communicates directly with the Go server over HTTP. OpenAPI does not run between them. It describes the requests and responses and produces compile time information for the frontend.

## API

The API exposes `POST /notes`, `GET /notes`, `GET /notes/{id}`, `PUT /notes/{id}`, and `DELETE /notes/{id}`. A note has an integer `id`, a nonempty `title`, and string `content`. Create and update reject a blank title with status `400`. Missing notes return status `404`. Delete returns status `204`.

The server stores notes in memory. Restarting the server clears them. Persistence, authentication, pagination, and multiuser behavior are outside this exercise.

## Frontend

The page uses a quiet editorial notebook direction for a learner testing the contract. It provides one form for creating or editing a note and a responsive list with edit and delete controls. Loading, empty, and error states are visible. All user facing copy avoids dash characters.

`openapi-typescript` generates `frontend/src/api/schema.ts`. Handwritten code imports `paths` and `components` from that file. No handwritten duplicate `Note` interface is allowed.

## Testing

Go handler tests exercise the real HTTP handler through `httptest` for CRUD, validation, and missing resources. Frontend tests exercise the typed request layer with the network boundary substituted and exercise the UI against a fake API. Type generation and the production frontend build are part of final verification.

## Running

The backend listens on `http://localhost:8080`. Vite serves the frontend on `http://localhost:5173`. The backend allows the frontend origin through CORS for local development.

