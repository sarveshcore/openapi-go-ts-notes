// ABOUTME: Implements the OpenAPI notes contract as a standard library HTTP handler.
// ABOUTME: Handles JSON, validation, status codes, route identifiers, and local development CORS.
package main

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"strconv"
	"strings"
)

type apiError struct {
	Message string `json:"message"`
}

type server struct {
	store *Store
}

func NewHandler(store *Store) http.Handler {
	api := &server{store: store}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /notes", api.listNotes)
	mux.HandleFunc("POST /notes", api.createNote)
	mux.HandleFunc("GET /notes/{id}", api.getNote)
	mux.HandleFunc("PUT /notes/{id}", api.updateNote)
	mux.HandleFunc("DELETE /notes/{id}", api.deleteNote)
	return allowLocalFrontend(mux)
}

func (s *server) listNotes(response http.ResponseWriter, _ *http.Request) {
	writeJSON(response, http.StatusOK, s.store.List())
}

func (s *server) createNote(response http.ResponseWriter, request *http.Request) {
	input, ok := readNoteInput(response, request)
	if !ok {
		return
	}
	writeJSON(response, http.StatusCreated, s.store.Create(input))
}

func (s *server) getNote(response http.ResponseWriter, request *http.Request) {
	id, ok := readNoteID(response, request)
	if !ok {
		return
	}
	note, err := s.store.Get(id)
	if err != nil {
		writeStoreError(response, err)
		return
	}
	writeJSON(response, http.StatusOK, note)
}

func (s *server) updateNote(response http.ResponseWriter, request *http.Request) {
	id, ok := readNoteID(response, request)
	if !ok {
		return
	}
	input, ok := readNoteInput(response, request)
	if !ok {
		return
	}
	note, err := s.store.Update(id, input)
	if err != nil {
		writeStoreError(response, err)
		return
	}
	writeJSON(response, http.StatusOK, note)
}

func (s *server) deleteNote(response http.ResponseWriter, request *http.Request) {
	id, ok := readNoteID(response, request)
	if !ok {
		return
	}
	if err := s.store.Delete(id); err != nil {
		writeStoreError(response, err)
		return
	}
	response.WriteHeader(http.StatusNoContent)
}

func readNoteInput(response http.ResponseWriter, request *http.Request) (NoteInput, bool) {
	var input NoteInput
	decoder := json.NewDecoder(request.Body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&input); err != nil {
		writeJSON(response, http.StatusBadRequest, apiError{Message: "Request body must be valid JSON."})
		return NoteInput{}, false
	}
	if err := decoder.Decode(&struct{}{}); !errors.Is(err, io.EOF) {
		writeJSON(response, http.StatusBadRequest, apiError{Message: "Request body must contain one JSON object."})
		return NoteInput{}, false
	}
	if strings.TrimSpace(input.Title) == "" {
		writeJSON(response, http.StatusBadRequest, apiError{Message: "Title is required."})
		return NoteInput{}, false
	}
	return input, true
}

func readNoteID(response http.ResponseWriter, request *http.Request) (int, bool) {
	id, err := strconv.Atoi(request.PathValue("id"))
	if err != nil || id < 1 {
		writeJSON(response, http.StatusNotFound, apiError{Message: "Note not found."})
		return 0, false
	}
	return id, true
}

func writeStoreError(response http.ResponseWriter, err error) {
	if errors.Is(err, ErrNoteNotFound) {
		writeJSON(response, http.StatusNotFound, apiError{Message: "Note not found."})
		return
	}
	writeJSON(response, http.StatusInternalServerError, apiError{Message: "Something went wrong."})
}

func writeJSON(response http.ResponseWriter, status int, value any) {
	response.Header().Set("Content-Type", "application/json")
	response.WriteHeader(status)
	_ = json.NewEncoder(response).Encode(value)
}

func allowLocalFrontend(next http.Handler) http.Handler {
	return http.HandlerFunc(func(response http.ResponseWriter, request *http.Request) {
		if request.Header.Get("Origin") == "http://localhost:5173" {
			response.Header().Set("Access-Control-Allow-Origin", "http://localhost:5173")
			response.Header().Set("Access-Control-Allow-Headers", "Content-Type")
			response.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		}
		if request.Method == http.MethodOptions {
			response.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(response, request)
	})
}
