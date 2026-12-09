#!/bin/sh
set -e

cd /app

# El volumen nombrado de node_modules se rellena desde la imagen al crearse.
# Si llega vacío (por ejemplo tras borrar el volumen), reinstala.
if [ ! -d node_modules ] || [ -z "$(ls -A node_modules 2>/dev/null)" ]; then
  if [ -f package-lock.json ]; then
    npm ci
  else
    npm install
  fi
fi

exec "$@"
