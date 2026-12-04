#!/bin/sh
set -eu

POT_PORT="${POT_PORT:-4416}"
POT_PROVIDER_URL_INTERNAL="http://127.0.0.1:${POT_PORT}"
export TOKEN_TTL_MINUTES="${TOKEN_TTL_MINUTES:-5}"

if [ "${POT_PROVIDER_AUTOSTART:-1}" = "1" ] && [ -f /opt/bgutil/build/main.js ]; then
  (
    while true; do
      node /opt/bgutil/build/main.js --host 127.0.0.1 --port "${POT_PORT}" >>/tmp/bgutil.log 2>&1
      echo "bgutil POT provider exited; restarting in 2s" >>/tmp/bgutil.log
      sleep 2
    done
  ) &
  POT_PID=$!
  READY=0
  i=0
  while [ "${i}" -lt 30 ]; do
    if python -c "import urllib.request; urllib.request.urlopen('${POT_PROVIDER_URL_INTERNAL}/ping', timeout=2).read()" >/dev/null 2>&1; then
      echo "bgutil POT provider ready on ${POT_PROVIDER_URL_INTERNAL}"
      READY=1
      break
    fi
    if ! kill -0 "${POT_PID}" 2>/dev/null; then
      echo "bgutil POT provider exited; continuing without it" >&2
      cat /tmp/bgutil.log >&2 || true
      break
    fi
    i=$((i + 1))
    sleep 1
  done
  if [ "${READY}" -ne 1 ] && kill -0 "${POT_PID}" 2>/dev/null; then
    echo "bgutil POT provider did not answer /ping in time; continuing" >&2
  fi
fi

exec "$@"
