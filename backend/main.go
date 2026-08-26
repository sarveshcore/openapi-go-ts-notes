// ABOUTME: Starts the notes HTTP service on the local development port.
// ABOUTME: Wires the in-memory store to the OpenAPI-compatible request handler.
package main

import (
	"log"
	"net/http"
)

func main() {
	address := ":8080"
	log.Printf("Paper Notes API listening on http://localhost%s", address)
	if err := http.ListenAndServe(address, NewHandler(NewStore())); err != nil {
		log.Fatal(err)
	}
}
