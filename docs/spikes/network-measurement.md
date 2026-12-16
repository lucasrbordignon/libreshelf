# M0-029 and M0-030 — Local network measurement

Run this procedure against a packaged spike build with development servers and remote debugging disabled. Use a fresh local app data directory and synthetic books. Record the OS build, app commit, renderer commit, WebView version, artifact SHA-256 and capture start/end times. Keep the manual update action untouched during the measurement.

## 1. Start a loopback control receiver

Use the adjacent `receiver.py`. It listens only on the test machine and writes UTC timestamps, the peer address and the request path to stdout. Use a unique token per run for the controls.

```python
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, HTTPServer

class Receiver(BaseHTTPRequestHandler):
    def do_GET(self):
        stamp = datetime.now(timezone.utc).isoformat()
        print(f"{stamp} {self.client_address[0]} {self.path}", flush=True)
        self.send_response(200)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(b"control received\n")

    def log_message(self, *_):
        pass

print("Listening on 127.0.0.1:8765", flush=True)
HTTPServer(("127.0.0.1", 8765), Receiver).serve_forever()
```

Run `python receiver.py` and keep its output. Start the packet capture first, then run `curl.exe -fsS http://127.0.0.1:8765/control/manual-RUNID` on Windows or `curl -fsS http://127.0.0.1:8765/control/manual-RUNID` on macOS/Linux. Keep the request visible in both the capture and the receiver log. If either is missing, fix the capture before interpreting results. Repeat the control after the test with a distinct path. Where the spike has a trusted, explicit test-only control action, exercise it before the measurement window to verify attribution to the same app or WebView process. Record which control was available.

## 2. Capture packets and attribute them to processes

Capture loopback and the active Ethernet/Wi-Fi interfaces together. Include IPv4, IPv6, DNS, TCP and UDP. Capture across subprocess startup and exit. Packet capture shows endpoints and protocol behavior. Capture host-side process events separately to map endpoint, timestamp and PID to the app and its WebView helpers. Save the process tree and runtime version. Account for independently running WebView updaters, shared helpers and OS DNS services.

| OS | Suggested capture and attribution |
|---|---|
| Windows | Wireshark with Npcap loopback support, plus Process Monitor with process creation and network activity. Preserve app and WebView2 events. |
| macOS | Wireshark or `tcpdump` on `lo0` and the active interface, plus `nettop` for app and WebKit networking processes. Use `sudo fs_usage -w -f network` for an additional host-side correlation trace where supported. Treat attribution gaps as inconclusive. |
| Linux | Wireshark or `tcpdump -i any`, plus `strace -ff -tt -e trace=network,process -o app.trace -- ./libreshelf` in a separate traced pass when allowed. Use `ss -tunap` for snapshots of live sockets. Check that tracing leaves the normal WebView sandbox functional. |

## 3. M0-029 — Observe normal startup and reading

1. Capture a 60-second idle baseline with libreshelf closed. Mark the exact test window and launch the packaged build.
2. Import and read the original `m0.epub`. Exercise the TOC, search, resume and typography changes. Keep the app idle for two minutes afterward to catch delayed tasks.
3. In a separate synthetic network fixture, point an external image, stylesheet and font reference at distinct receiver paths such as `/book/RUNID/image`, `/book/RUNID/style` and `/book/RUNID/font`. Open the same fixture under each renderer. The receiver should see only deliberate controls. Also record blocked requests from the spike's request instrumentation when available. Loopback alone covers the local receiver case. Inspect the full capture and process trace for non-loopback traffic, including UDP and DNS. If a second test machine is available, repeat with a receiver reachable only on a test LAN to distinguish loopback controls from LAN egress.
4. Save the receiver output, packet capture, process events, app logs and timestamps. Record any observed file load failures or unexplained traffic. Correlate process and packet evidence before assigning a result. A missing positive control or capture gap leaves the relevant check inconclusive.

## 4. M0-030 — Confirm operation without network access

Use a disposable VM with its virtual network adapter disconnected, or disconnect network access for the test machine without altering its security policy. Record the isolation method and verify the machine cannot reach a known external endpoint. Cold-start the packaged build, import the local fixture, read and navigate it, search, save position, exit fully and relaunch. Verify the same passage is restored. Repeat for both renderers wherever the spike supports them. Reconnect afterward. Report offline usability independently of the attempted-egress result from M0-029.

Keep raw logs with the run record. Inspect any captures for unrelated personal traffic before sharing them. No run has been performed using this procedure yet.
