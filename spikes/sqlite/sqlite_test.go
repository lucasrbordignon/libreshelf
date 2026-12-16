package sqlite_test

import (
	"database/sql"
	"embed"
	"path/filepath"
	"testing"

	"github.com/pressly/goose/v3"
	_ "modernc.org/sqlite"
)

//go:embed migrations/*.sql
var migrations embed.FS

func TestMigrateReopenSearchAndRollback(t *testing.T) {
	goose.SetBaseFS(migrations)
	t.Cleanup(func() { goose.SetBaseFS(nil) })
	if err := goose.SetDialect("sqlite3"); err != nil { t.Fatal(err) }
	filename := filepath.Join(t.TempDir(), "library.db")
	open := func() *sql.DB {
		db, err := sql.Open("sqlite", filename)
		if err != nil { t.Fatal(err) }
		return db
	}
	db := open()
	if err := goose.UpTo(db, "migrations", 1); err != nil { db.Close(); t.Fatal(err) }
	if _, err := db.Exec("INSERT INTO books(title) VALUES (?), (?)", "Café brasileiro", "Cafeteria"); err != nil { db.Close(); t.Fatal(err) }
	if _, err := db.Exec("INSERT INTO books_fts(rowid,title) SELECT id,title FROM books"); err != nil { db.Close(); t.Fatal(err) }
	if err := db.Close(); err != nil { t.Fatal(err) }
	db = open()
	defer db.Close()
	for _, query := range []struct{match string; count int}{{"cafe", 1}, {"caf*", 2}} {
		var count int
		if err := db.QueryRow("SELECT count(*) FROM books_fts WHERE books_fts MATCH ?", query.match).Scan(&count); err != nil || count != query.count {
			t.Fatalf("MATCH %q = %d, want %d; error = %v", query.match, count, query.count, err)
		}
	}
	if err := goose.Up(db, "migrations"); err == nil { t.Fatal("intentionally broken migration succeeded") }
	var count int
	if err := db.QueryRow("SELECT count(*) FROM sqlite_master WHERE name = 'must_roll_back'").Scan(&count); err != nil || count != 0 {
		t.Fatalf("rollback schema probe count = %d; error = %v", count, err)
	}
	version, err := goose.GetDBVersion(db)
	if err != nil || version != 1 { t.Fatalf("schema version = %d; error = %v", version, err) }
	t.Log("verified zero-state migration, reopen, accent and prefix matching, and transactional rollback")
}
