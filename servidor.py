#!/usr/bin/env python3
"""Servidor local del Cuarenta: sirve el juego en http://127.0.0.1:8741/ (solo en esta computadora).

Se usa un servidor y no el archivo directo para que las frases y opciones guardadas sigan en el mismo sitio.
"""
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

AQUI = os.path.dirname(os.path.abspath(__file__))
PUERTO = 8741


class Manejador(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=AQUI, **k)

    def end_headers(self):
        # Sin esto el navegador puede usar un juego.js viejo con un index.html nuevo y la página falla.
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def log_message(self, *a):
        pass


if __name__ == '__main__':
    ThreadingHTTPServer(('127.0.0.1', PUERTO), Manejador).serve_forever()
