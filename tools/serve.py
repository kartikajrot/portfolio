"""Static file server for local preview that disables browser caching.

Usage: python3 serve.py <directory> <port>
"""
import functools
import http.server
import sys


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    """Serves files with Cache-Control: no-store so every reload picks up edits."""

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    directory, port = sys.argv[1], int(sys.argv[2])
    handler = functools.partial(NoCacheHandler, directory=directory)
    http.server.ThreadingHTTPServer(("", port), handler).serve_forever()
