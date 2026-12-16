-- +goose Up
ALTER TABLE library_books ADD COLUMN reading_percent INTEGER NOT NULL DEFAULT 0;
ALTER TABLE library_books ADD COLUMN last_read_at INTEGER NOT NULL DEFAULT 0;

-- +goose Down
ALTER TABLE library_books DROP COLUMN last_read_at;
ALTER TABLE library_books DROP COLUMN reading_percent;
