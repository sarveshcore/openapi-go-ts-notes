// ABOUTME: Exercises the notes API through its real HTTP handler boundary.
// ABOUTME: Protects CRUD status codes, JSON payloads, validation, missing resources, and CORS.
package main

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"reflect"
	"testing"
)

func TestHandlerCompletesTheCRUDLifecycle(t *testing.T) {
	handler := NewHandler(NewStore())

	created := performRequest(t, handler, http.MethodPost, "/notes", `{"title":"Learn OpenAPI","content":"Use one contract"}`)
	if created.Code != http.StatusCreated {
		t.Fatalf("POST /notes status = %d, want %d", created.Code, http.StatusCreated)
	}
	assertJSON(t, created, Note{ID: 1, Title: "Learn OpenAPI", Content: "Use one contract"})

	listed := performRequest(t, handler, http.MethodGet, "/notes", "")
	if listed.Code != http.StatusOK {
		t.Fatalf("GET /notes status = %d, want %d", listed.Code, http.StatusOK)
	}
	assertJSON(t, listed, []Note{{ID: 1, Title: "Learn OpenAPI", Content: "Use one contract"}})

	read := performRequest(t, handler, http.MethodGet, "/notes/1", "")
	if read.Code != http.StatusOK {
		t.Fatalf("GET /notes/1 status = %d, want %d", read.Code, http.StatusOK)
	}
	assertJSON(t, read, Note{ID: 1, Title: "Learn OpenAPI", Content: "Use one contract"})

	updated := performRequest(t, handler, http.MethodPut, "/notes/1", `{"title":"Understand OpenAPI","content":"The contract connects languages"}`)
	if updated.Code != http.StatusOK {
		t.Fatalf("PUT /notes/1 status = %d, want %d", updated.Code, http.StatusOK)
	}
	assertJSON(t, updated, Note{ID: 1, Title: "Understand OpenAPI", Content: "The contract connects languages"})

	deleted := performRequest(t, handler, http.MethodDelete, "/notes/1", "")
	if deleted.Code != http.StatusNoContent {
		t.Fatalf("DELETE /notes/1 status = %d, want %d", deleted.Code, http.StatusNoContent)
	}
	if deleted.Body.Len() != 0 {
		t.Fatalf("DELETE /notes/1 body = %q, want empty", deleted.Body.String())
	}

	missing := performRequest(t, handler, http.MethodGet, "/notes/1", "")
	if missing.Code != http.StatusNotFound {
		t.Fatalf("GET deleted note status = %d, want %d", missing.Code, http.StatusNotFound)
	}
	assertJSON(t, missing, apiError{Message: "Note not found."})
}

func TestHandlerRejectsInvalidNoteBodies(t *testing.T) {
	handler := NewHandler(NewStore())
	tests := []struct {
		name string
		body string
	}{
		{name: "blank title", body: `{"title":"   ","content":"No title"}`},
		{name: "malformed JSON", body: `{"title":`},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			response := performRequest(t, handler, http.MethodPost, "/notes", test.body)
			if response.Code != http.StatusBadRequest {
				t.Fatalf("status = %d, want %d", response.Code, http.StatusBadRequest)
			}
		})
	}
}

func TestHandlerReportsMissingNotes(t *testing.T) {
	handler := NewHandler(NewStore())
	for _, method := range []string{http.MethodGet, http.MethodPut, http.MethodDelete} {
		response := performRequest(t, handler, method, "/notes/99", `{"title":"Missing","content":""}`)
		if response.Code != http.StatusNotFound {
			t.Fatalf("%s /notes/99 status = %d, want %d", method, response.Code, http.StatusNotFound)
		}
	}
}

func TestHandlerAllowsTheLocalFrontendOrigin(t *testing.T) {
	handler := NewHandler(NewStore())
	request := httptest.NewRequest(http.MethodOptions, "/notes", nil)
	request.Header.Set("Origin", "http://localhost:5173")
	request.Header.Set("Access-Control-Request-Method", http.MethodPost)
	response := httptest.NewRecorder()

	handler.ServeHTTP(response, request)

	if response.Code != http.StatusNoContent {
		t.Fatalf("OPTIONS /notes status = %d, want %d", response.Code, http.StatusNoContent)
	}
	if got := response.Header().Get("Access-Control-Allow-Origin"); got != "http://localhost:5173" {
		t.Fatalf("Access-Control-Allow-Origin = %q, want local frontend origin", got)
	}
}

func performRequest(t *testing.T, handler http.Handler, method, path, body string) *httptest.ResponseRecorder {
	t.Helper()
	request := httptest.NewRequest(method, path, bytes.NewBufferString(body))
	if body != "" {
		request.Header.Set("Content-Type", "application/json")
	}
	response := httptest.NewRecorder()
	handler.ServeHTTP(response, request)
	return response
}

func assertJSON[T any](t *testing.T, response *httptest.ResponseRecorder, want T) {
	t.Helper()
	var got T
	if err := json.NewDecoder(response.Body).Decode(&got); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("response = %#v, want %#v", got, want)
	}
}
