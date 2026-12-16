-- +goose Up
CREATE TABLE must_roll_back (value TEXT);
INSERT INTO table_that_does_not_exist (value) VALUES ('rollback');

-- +goose Down
DROP TABLE must_roll_back;
