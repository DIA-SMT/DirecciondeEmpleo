#!/usr/bin/env bash
# Sube la plataforma al servidor. Solo toca /srv/empleo y el servicio "empleo"; nunca pisa el .env ni los datos.
set -euo pipefail
cd "$(dirname "$0")/.."
(cd servidor && npm test >/dev/null) || { echo "Las pruebas fallaron: no se sube nada."; exit 1; }
tar cf - index.html demo/index.html servidor/{servidor,ia,ayuda,base,reglas,util,cursos,usuario}.mjs servidor/esquema.sql servidor/package.json servidor/package-lock.json | ssh vps-ambiente '
  set -e; umask 022
  tar xf - --no-same-owner -C /srv/empleo
  cd /srv/empleo; chmod 755 demo servidor; chmod 644 index.html demo/index.html servidor/*.mjs servidor/*.sql servidor/*.json
  cd servidor; npm ci --omit=dev --ignore-scripts --no-audit --no-fund --loglevel=error
  systemctl restart empleo; sleep 2; systemctl is-active empleo
  curl -fsS http://127.0.0.1:3035/api/version; echo'
