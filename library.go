package main

import (
	"bytes"
	"context"
	"crypto/sha256"
	"database/sql"
	"embed"
	"encoding/hex"
	"errors"
	"io"
	"io/fs"
	"os"
	"path/filepath"
	"strings"

	"github.com/lucasrbordignon/go-epub"
	"github.com/pressly/goose/v3"
	_ "modernc.org/sqlite"
)

const maxImportBytes = 64 << 20

//go:embed migrations/*.sql
var libraryMigrations embed.FS

type LibraryBook struct {
	ID         string `json:"id"`
	Title      string `json:"title"`
	Authors    string `json:"authors"`
	Size       int64  `json:"size"`
	Progress   int    `json:"progress"`
	Started    bool   `json:"started"`
	LastReadAt int64  `json:"lastReadAt"`
}

type library struct{ db *sql.DB }

func openLibrary(dir string) (*library, error) {
	if err := os.MkdirAll(dir, 0700); err != nil {
		return nil, err
	}
	db, err := sql.Open("sqlite", filepath.Join(dir, "library.db"))
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1)
	migrations, err := fs.Sub(libraryMigrations, "migrations")
	if err != nil {
		db.Close()
		return nil, err
	}
	provider, err := goose.NewProvider(goose.DialectSQLite3, db, migrations)
	if err == nil {
		_, err = provider.Up(context.Background())
	}
	if err != nil {
		db.Close()
		return nil, err
	}
	return &library{db: db}, nil
}

func (l *library) books(ctx context.Context) ([]LibraryBook, error) {
	rows, err := l.db.QueryContext(ctx, `SELECT id, title, authors, length(publication), reading_percent,
		formatted_position <> '' OR last_chapter > 0 OR last_read_at > 0, last_read_at
		FROM library_books ORDER BY title COLLATE NOCASE, id`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	books := []LibraryBook{}
	for rows.Next() {
		var book LibraryBook
		if err := rows.Scan(&book.ID, &book.Title, &book.Authors, &book.Size, &book.Progress, &book.Started, &book.LastReadAt); err != nil {
			return nil, err
		}
		books = append(books, book)
	}
	return books, rows.Err()
}

func (l *library) importBook(ctx context.Context, path string) error {
	file, err := os.Open(path)
	if err != nil {
		return err
	}
	defer file.Close()
	info, err := file.Stat()
	if err != nil {
		return err
	}
	if !info.Mode().IsRegular() {
		return errors.New("select a regular EPUB file")
	}
	publication, err := io.ReadAll(io.LimitReader(file, maxImportBytes+1))
	if err != nil {
		return err
	}
	if len(publication) > maxImportBytes {
		return errors.New("the EPUB exceeds the 64 MiB import limit")
	}
	book, err := epub.OpenReader(bytes.NewReader(publication), int64(len(publication)))
	if err != nil {
		return err
	}
	defer book.Close()
	metadata := book.Metadata()
	title := strings.TrimSpace(strings.Join(metadata.Titles, " / "))
	if title == "" {
		title = strings.TrimSuffix(filepath.Base(path), filepath.Ext(path))
	}
	key := sha256.Sum256(publication)
	_, err = l.db.ExecContext(ctx, `INSERT INTO library_books(id, title, authors, publication)
		VALUES (?, ?, ?, ?) ON CONFLICT(id) DO NOTHING`,
		hex.EncodeToString(key[:]), title, strings.Join(metadata.Creators, ", "), publication)
	return err
}
