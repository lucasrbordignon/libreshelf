"""Loopback-only positive control for the libreshelf network measurement."""

from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, HTTPServer


class Receiver(BaseHTTPRequestHandler):
    def do_GET(self):
        timestamp = datetime.now(timezone.utc).isoformat()
        print(f"{timestamp} {self.client_address[0]} {self.path}", flush=True)
        payload = b"control received\n"
        self.send_response(200)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(payload)

    def log_message(self, *_):
        pass


if __name__ == "__main__":
    print("Listening on 127.0.0.1:8765", flush=True)
    with HTTPServer(("127.0.0.1", 8765), Receiver) as server:
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
