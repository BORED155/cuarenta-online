#!/bin/sh
# Abre el Cuarenta: levanta el servidor local si no está corriendo y abre el navegador.
cd "$(dirname "$0")" || exit 1
URL=http://127.0.0.1:8741
if ! curl -s "$URL/index.html" >/dev/null; then
  nohup python3 servidor.py >/dev/null 2>&1 &
  for _ in 1 2 3 4 5 6 7 8 9 10; do
    sleep 0.3
    curl -s "$URL/index.html" >/dev/null && break
  done
fi
xdg-open "$URL/"
