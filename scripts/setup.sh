#!/usr/bin/env sh
set -eu
case "$(uname -s)" in
  Darwin)
    xcode-select -p || { echo 'Install the Xcode command line tools with xcode-select --install.'; exit 1; }
    for tool in go node task git; do
      command -v "$tool" >/dev/null 2>&1 || brew install "$tool"
    done
    ;;
  Linux)
    . /etc/os-release
    if [ "$ID" != ubuntu ] || [ "$VERSION_ID" != 24.04 ]; then
      echo 'This setup path targets Ubuntu 24.04.'
      exit 1
    fi
    sudo apt-get update
    sudo apt-get install -y git build-essential pkg-config libgtk-4-dev libwebkitgtk-6.0-dev
    pkg-config --modversion gtk4 webkitgtk-6.0
    command -v go >/dev/null || { echo 'Install the selected Go distribution and add it to PATH.'; exit 1; }
    command -v node >/dev/null || { echo 'Activate the selected Node distribution with npm.'; exit 1; }
    command -v task >/dev/null || go install github.com/go-task/task/v3/cmd/task@latest
    ;;
  *) echo 'Unsupported platform'; exit 1 ;;
esac
git --version
go version
node --version
npm --version
go_bin="$(go env GOBIN)"
export PATH="${go_bin:-$(go env GOPATH)/bin}:$PATH"
if ! command -v wails3 >/dev/null; then
  : "${WAILS_VERSION:?Set WAILS_VERSION to the selected Wails v3 candidate}"
  go install "github.com/wailsapp/wails/v3/cmd/wails3@$WAILS_VERSION"
fi
command -v golangci-lint >/dev/null || go install github.com/golangci/golangci-lint/v2/cmd/golangci-lint@latest
command -v govulncheck >/dev/null || go install golang.org/x/vuln/cmd/govulncheck@latest
wails3 version
wails3 doctor
