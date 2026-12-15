package main

import (
	"errors"
	"os"
	"path/filepath"
	"runtime"
)

func dataDirectory() (string, error) {
	home, err := os.UserHomeDir()
	switch runtime.GOOS {
	case "windows":
		if dir := os.Getenv("LOCALAPPDATA"); filepath.IsAbs(dir) { return filepath.Join(dir, "libreshelf"), nil }
		return "", errors.New("LOCALAPPDATA is unavailable")
	case "darwin":
		if err != nil { return "", err }
		return filepath.Join(home, "Library", "Application Support", "libreshelf"), nil
	default:
		if dir := os.Getenv("XDG_DATA_HOME"); filepath.IsAbs(dir) { return filepath.Join(dir, "libreshelf"), nil }
		if err != nil { return "", err }
		return filepath.Join(home, ".local", "share", "libreshelf"), nil
	}
}
