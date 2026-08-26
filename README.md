<!-- ABOUTME: Explains how to generate, test, and run the OpenAPI notes exercise. -->
<!-- ABOUTME: Shows which layer is the contract, server, generated types, and browser client. -->

# OpenAPI Notes

A small learning project with a Go CRUD backend and a TypeScript webpage connected by an OpenAPI contract.

OpenAPI is not a running proxy in this project. The browser sends HTTP requests directly to Go. [`api/openapi.yaml`](api/openapi.yaml) describes those requests and responses, and `openapi-typescript` converts the description into frontend types.

```text
api/openapi.yaml
    ├── Go backend implements the contract
    └── openapi-typescript generates frontend/src/api/schema.ts
                                      └── handwritten fetch layer uses the types
```

## Project layout

```text
api/openapi.yaml             API source of truth
backend/                     Go store and HTTP service
frontend/src/api/schema.ts   Generated TypeScript declarations
frontend/src/api/notes.ts    Handwritten typed request layer
frontend/src/app.ts          Browser behavior
frontend/src/style.css       Notebook visual system
```

## Prerequisites

- Go 1.22 or newer
- Node.js 22 or newer
- npm 10 or newer

## Generate the TypeScript API declarations

```bash
cd frontend
npm install
npm run generate:api
```

Run generation whenever [`api/openapi.yaml`](api/openapi.yaml) changes. Check for drift without rewriting the file:

```bash
npm run check:api
```

## Test

Backend:

```bash
cd backend
go test ./...
go vet ./...
```

Frontend:

```bash
cd frontend
npm test
npm run build
```

## Run

Start the Go API in one terminal:

```bash
cd backend
go run .
```

Start the webpage in another terminal:

```bash
cd frontend
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The API listens at [http://localhost:8080](http://localhost:8080).

The store is intentionally in memory. Restarting the Go process clears all notes.

