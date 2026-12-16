package main

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestShellCSPAndBinding(t *testing.T) {
	response := httptest.NewRecorder()
	handler := shellCSP(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusNoContent)
	}))
	handler.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/", nil))
	policy := response.Header().Get("Content-Security-Policy")
	for _, directive := range []string{"default-src 'none'", "object-src 'none'", "frame-src 'self'", "form-action 'none'", "base-uri 'none'"} {
		if !strings.Contains(policy, directive) {
			t.Errorf("missing %s in %q", directive, policy)
		}
	}
	if name := (&DesktopService{}).ProductName(); name != "libreshelf" {
		t.Fatalf("unexpected desktop name %q", name)
	}
}
