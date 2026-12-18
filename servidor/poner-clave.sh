#!/usr/bin/env bash
# Se corre en el servidor: guarda la clave de OpenRouter de Migue Empleo sin mostrarla y reinicia solo Empleo.
set -euo pipefail
read -rsp 'Pegá la clave de OpenRouter y apretá Enter (no se va a ver): ' K; echo
K=$(printf %s "$K" | tr -d '[:space:]')
[[ $K =~ ^sk-or-[A-Za-z0-9_-]{20,}$ ]] || { echo 'Eso no parece una clave de OpenRouter (empiezan con sk-or-). No cambié nada.'; exit 1; }
E=$(printf 'header = "Authorization: Bearer %s"' "$K" | curl -s -o /tmp/empleo-clave.$$ -w '%{http_code}' -m 15 -K - https://openrouter.ai/api/v1/key) || true
L=$(grep -o '"limit":[^,}]*' /tmp/empleo-clave.$$ 2>/dev/null | head -1 | cut -d: -f2) || true
rm -f /tmp/empleo-clave.$$
[ "$E" = 200 ] || { echo "OpenRouter no aceptó la clave (respuesta $E). No cambié nada."; exit 1; }
umask 077
printf '# Clave de OpenRouter exclusiva de Migue Empleo\nOPENROUTER_API_KEY=%s\n' "$K" > /srv/empleo/.env
systemctl restart empleo; sleep 2
systemctl is-active -q empleo && journalctl -u empleo -n 3 --no-pager -o cat | grep -q 'Migue conectado a la IA' && echo 'Listo: Migue ya está conectado a la IA.'
if [ -z "$L" ] || [ "$L" = null ]; then echo 'Ojo: esta clave no tiene tope de gasto. Ponéselo en openrouter.ai.'; else echo "Tope de gasto de la clave: US\$ $L"; fi
