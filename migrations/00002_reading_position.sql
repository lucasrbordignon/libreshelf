-- +goose Up
ALTER TABLE library_books ADD COLUMN last_chapter INTEGER NOT NULL DEFAULT 0;

-- +goose Down
ALTER TABLE library_books DROP COLUMN last_chapter;
