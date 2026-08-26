// ABOUTME: Protects the observable behavior of the in-memory note store.
// ABOUTME: Covers identifier assignment, ordering, updates, deletion, and missing notes.
package main

import (
	"errors"
	"reflect"
	"testing"
)

func TestStoreCreatesNotesWithSequentialIDs(t *testing.T) {
	store := NewStore()

	first := store.Create(NoteInput{Title: "First", Content: "One"})
	second := store.Create(NoteInput{Title: "Second", Content: "Two"})

	wantFirst := Note{ID: 1, Title: "First", Content: "One"}
	wantSecond := Note{ID: 2, Title: "Second", Content: "Two"}
	if first != wantFirst {
		t.Fatalf("first note = %#v, want %#v", first, wantFirst)
	}
	if second != wantSecond {
		t.Fatalf("second note = %#v, want %#v", second, wantSecond)
	}
	if got, want := store.List(), []Note{wantFirst, wantSecond}; !reflect.DeepEqual(got, want) {
		t.Fatalf("List() = %#v, want %#v", got, want)
	}
}

func TestStoreUpdatesAnExistingNote(t *testing.T) {
	store := NewStore()
	created := store.Create(NoteInput{Title: "Draft", Content: "Before"})

	updated, err := store.Update(created.ID, NoteInput{Title: "Final", Content: "After"})

	if err != nil {
		t.Fatalf("Update() error = %v", err)
	}
	want := Note{ID: created.ID, Title: "Final", Content: "After"}
	if updated != want {
		t.Fatalf("Update() = %#v, want %#v", updated, want)
	}
	stored, err := store.Get(created.ID)
	if err != nil {
		t.Fatalf("Get() error = %v", err)
	}
	if stored != want {
		t.Fatalf("Get() = %#v, want %#v", stored, want)
	}
}

func TestStoreDeletesANote(t *testing.T) {
	store := NewStore()
	created := store.Create(NoteInput{Title: "Temporary", Content: "Remove me"})

	if err := store.Delete(created.ID); err != nil {
		t.Fatalf("Delete() error = %v", err)
	}
	if got := store.List(); len(got) != 0 {
		t.Fatalf("List() after Delete() = %#v, want empty list", got)
	}
}

func TestStoreReportsMissingNotes(t *testing.T) {
	store := NewStore()

	if _, err := store.Get(99); !errors.Is(err, ErrNoteNotFound) {
		t.Fatalf("Get() error = %v, want ErrNoteNotFound", err)
	}
	if _, err := store.Update(99, NoteInput{Title: "Missing", Content: ""}); !errors.Is(err, ErrNoteNotFound) {
		t.Fatalf("Update() error = %v, want ErrNoteNotFound", err)
	}
	if err := store.Delete(99); !errors.Is(err, ErrNoteNotFound) {
		t.Fatalf("Delete() error = %v, want ErrNoteNotFound", err)
	}
}
