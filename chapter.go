package main

import (
	"bytes"
	"context"
	"encoding/xml"
	"errors"
	"io"
	"strings"
	"time"

	"github.com/lucasrbordignon/go-epub"
)

const maxTextChapterBytes = 4 << 20

type ReadingChapter struct {
	Index      int      `json:"index"`
	Count      int      `json:"count"`
	Paragraphs []string `json:"paragraphs"`
}

func (l *library) chapter(ctx context.Context, id string, index int) (ReadingChapter, error) {
	var result ReadingChapter
	var contents []byte
	var savedIndex int
	err := l.db.QueryRowContext(ctx, `SELECT publication, last_chapter FROM library_books WHERE id = ?`, id).Scan(&contents, &savedIndex)
	if err != nil {
		return result, err
	}
	book, err := epub.OpenReader(bytes.NewReader(contents), int64(len(contents)))
	if err != nil {
		return result, err
	}
	defer book.Close()
	var chapters []epub.Resource
	for _, chapter := range book.Spine() {
		if resource, ok := book.Resource(chapter.IDRef); ok && resource.MediaType == "application/xhtml+xml" {
			chapters = append(chapters, resource)
		}
	}
	if index == -1 {
		index = savedIndex
	}
	if index < 0 || index >= len(chapters) {
		return result, errors.New("chapter is unavailable in the text preview")
	}
	source, err := book.OpenResource(chapters[index].Path)
	if err != nil {
		return result, err
	}
	defer source.Close()
	data, err := io.ReadAll(io.LimitReader(source, maxTextChapterBytes+1))
	if err != nil {
		return result, err
	}
	if len(data) > maxTextChapterBytes {
		return result, errors.New("chapter exceeds the text preview limit")
	}
	paragraphs, err := chapterParagraphs(data)
	if err != nil {
		return result, err
	}
	if _, err := l.db.ExecContext(ctx, `UPDATE library_books SET last_chapter = ?, last_read_at = ? WHERE id = ?`, index, time.Now().UnixMilli(), id); err != nil {
		return result, err
	}
	return ReadingChapter{Index: index, Count: len(chapters), Paragraphs: paragraphs}, nil
}

func chapterParagraphs(data []byte) ([]string, error) {
	decoder := xml.NewDecoder(bytes.NewReader(data))
	var text strings.Builder
	paragraphs := []string{}
	flush := func() {
		if line := strings.Join(strings.Fields(text.String()), " "); line != "" {
			paragraphs = append(paragraphs, line)
		}
		text.Reset()
	}
	insideBody := false
	for {
		token, err := decoder.Token()
		if errors.Is(err, io.EOF) {
			flush()
			return paragraphs, nil
		}
		if err != nil {
			return nil, err
		}
		switch element := token.(type) {
		case xml.StartElement:
			if element.Name.Local == "body" {
				insideBody = true
			}
			if !insideBody {
				continue
			}
			switch element.Name.Local {
			case "script", "style", "svg", "math":
				if err := decoder.Skip(); err != nil {
					return nil, err
				}
			case "br", "p", "div", "li", "section", "blockquote", "h1", "h2", "h3", "h4", "h5", "h6":
				flush()
			}
		case xml.EndElement:
			if element.Name.Local == "body" {
				insideBody = false
			}
		case xml.CharData:
			if insideBody {
				text.Write(element)
			}
		}
	}
}
