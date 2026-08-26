// ABOUTME: Stores notes in memory and exposes the CRUD operations used by the HTTP layer.
// ABOUTME: Protects shared state for concurrent requests and returns notes in identifier order.
package main

import (
	"errors"
	"sort"
	"sync"
)

var ErrNoteNotFound = errors.New("note not found")

type Note struct {
	ID      int    `json:"id"`
	Title   string `json:"title"`
	Content string `json:"content"`
}

type NoteInput struct {
	Title   string `json:"title"`
	Content string `json:"content"`
}

type Store struct {
	mu     sync.RWMutex
	nextID int
	notes  map[int]Note
}

func NewStore() *Store {
	return &Store{
		nextID: 1,
		notes:  make(map[int]Note),
	}
}

func (s *Store) Create(input NoteInput) Note {
	s.mu.Lock()
	defer s.mu.Unlock()

	note := Note{ID: s.nextID, Title: input.Title, Content: input.Content}
	s.notes[note.ID] = note
	s.nextID++
	return note
}

func (s *Store) List() []Note {
	s.mu.RLock()
	defer s.mu.RUnlock()

	notes := make([]Note, 0, len(s.notes))
	for _, note := range s.notes {
		notes = append(notes, note)
	}
	sort.Slice(notes, func(i, j int) bool {
		return notes[i].ID < notes[j].ID
	})
	return notes
}

func (s *Store) Get(id int) (Note, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	note, ok := s.notes[id]
	if !ok {
		return Note{}, ErrNoteNotFound
	}
	return note, nil
}

func (s *Store) Update(id int, input NoteInput) (Note, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	if _, ok := s.notes[id]; !ok {
		return Note{}, ErrNoteNotFound
	}
	note := Note{ID: id, Title: input.Title, Content: input.Content}
	s.notes[id] = note
	return note, nil
}

func (s *Store) Delete(id int) error {
	s.mu.Lock()
	defer s.mu.Unlock()

	if _, ok := s.notes[id]; !ok {
		return ErrNoteNotFound
	}
	delete(s.notes, id)
	return nil
}
