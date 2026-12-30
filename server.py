"""Serve SQL Worksheet Lab locally with Python's standard library."""
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import mimetypes

ROOT = Path(__file__).resolve().parent
mimetypes.add_type("application/wasm", ".wasm")
mimetypes.add_type("application/javascript", ".js")


def main():
    parser = ArgumentParser(description="Start SQL Worksheet Lab.")
    parser.add_argument("--port", type=int, default=8000, help="Local port (default: 8000)")
    args = parser.parse_args()
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT))
    try:
        with ThreadingHTTPServer(("127.0.0.1", args.port), handler) as server:
            print(f"SQL Worksheet Lab is running: http://127.0.0.1:{server.server_port}/", flush=True)
            print("Press Ctrl+C to stop the local server.", flush=True)
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                print("\nServer stopped.")
    except OSError as exc:
        raise SystemExit(f"Could not start the local server: {exc}\nTry: python server.py --port 8001") from exc


if __name__ == "__main__":
    main()
