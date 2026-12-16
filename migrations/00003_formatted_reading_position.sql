-- +goose Up
ALTER TABLE library_books ADD COLUMN formatted_position TEXT NOT NULL DEFAULT '';

-- +goose Down
ALTER TABLE library_books DROP COLUMN formatted_position;
