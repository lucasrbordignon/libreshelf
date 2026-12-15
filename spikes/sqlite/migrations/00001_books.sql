-- +goose Up
CREATE TABLE books (id INTEGER PRIMARY KEY, title TEXT NOT NULL);
CREATE VIRTUAL TABLE books_fts USING fts5(title, tokenize='unicode61 remove_diacritics 2');

-- +goose Down
DROP TABLE books_fts;
DROP TABLE books;
