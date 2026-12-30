#!/bin/sh
set -eu
data_dir="${VIEWS_DATA_DIR:-/data}"
if [ "$(id -u)" = 0 ]; then
  mkdir -p "$data_dir"
  chown node:node "$data_dir"
  chmod 700 "$data_dir"
  for f in views.sqlite views.sqlite-wal views.sqlite-shm; do
    if [ -f "$data_dir/$f" ]; then chown node:node "$data_dir/$f"; chmod 600 "$data_dir/$f"; fi
  done
  exec runuser -u node -- node standalone/server.js
fi
exec node standalone/server.js
