package main

import (
	"bytes"
	"context"
	"database/sql"
	"encoding/hex"
	"errors"
	"net/http"
	"strings"
	"time"
)

func (s *DesktopService) ReadingPosition(ctx context.Context, id string) (string, error) {
	var position string
	err := s.library.db.QueryRowContext(ctx, `SELECT formatted_position FROM library_books WHERE id = ?`, id).Scan(&position)
	return position, err
}

func (s *DesktopService) SaveReadingPosition(ctx context.Context, id, position string, percent int) error {
	if len(position) > 4096 || !strings.HasPrefix(position, "epubcfi(") || !strings.HasSuffix(position, ")") {
		return errors.New("invalid EPUB reading position")
	}
	if percent < 0 || percent > 100 {
		return errors.New("invalid reading progress")
	}
	result, err := s.library.db.ExecContext(ctx, `UPDATE library_books SET formatted_position = ?, reading_percent = ?, last_read_at = ? WHERE id = ?`, position, percent, time.Now().UnixMilli(), id)
	if err != nil {
		return err
	}
	count, err := result.RowsAffected()
	if err == nil && count == 0 {
		return sql.ErrNoRows
	}
	return err
}

const publicationPrefix = "/publication/"

func (l *library) servePublication(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		id, found := strings.CutPrefix(r.URL.Path, publicationPrefix)
		if !found {
			next.ServeHTTP(w, r)
			return
		}
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			w.Header().Set("Allow", "GET, HEAD")
			w.WriteHeader(http.StatusMethodNotAllowed)
			return
		}
		if len(id) != 64 {
			http.NotFound(w, r)
			return
		}
		if _, err := hex.DecodeString(id); err != nil {
			http.NotFound(w, r)
			return
		}
		var publication []byte
		if err := l.db.QueryRowContext(r.Context(), `SELECT publication FROM library_books WHERE id = ?`, id).Scan(&publication); err != nil {
			if errors.Is(err, sql.ErrNoRows) {
				http.NotFound(w, r)
			} else {
				http.Error(w, "Could not load the stored EPUB", http.StatusInternalServerError)
			}
			return
		}
		w.Header().Set("Content-Type", "application/epub+zip")
		w.Header().Set("Content-Disposition", `attachment; filename="book.epub"`)
		w.Header().Set("Cache-Control", "no-store")
		http.ServeContent(w, r, "book.epub", time.Time{}, bytes.NewReader(publication))
	})
}
