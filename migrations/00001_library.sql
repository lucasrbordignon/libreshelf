-- +goose Up
CREATE TABLE library_books (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    authors TEXT NOT NULL,
    publication BLOB NOT NULL
);

-- +goose Down
DROP TABLE library_books;
