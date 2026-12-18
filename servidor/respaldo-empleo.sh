#!/bin/bash
#
# Copia diaria de Empleo (empleo.195-35-42-168.sslip.io). Mismo esquema que los respaldos de los otros proyectos.
# Copia la base "empleo" entera y la configuración que no está en git. Queda solo para root y solo en este servidor.
#
# Cómo se restaura, en una base vacía:
#   systemctl stop empleo
#   sudo -u postgres dropdb --if-exists empleo && sudo -u postgres createdb -O empleo empleo
#   sudo -u postgres /usr/lib/postgresql/16/bin/pg_restore -d empleo --role=empleo --no-owner < /srv/respaldos/empleo/empleo-AAAAMMDD-HHMM.dump
#   sudo -u postgres psql -c 'revoke connect on database empleo from public'
#   systemctl start empleo
set -uo pipefail
umask 077
cd /   # el usuario postgres no puede entrar a /root

DESTINO=/srv/respaldos/empleo
CONSERVAR=14          # copias diarias que se guardan
MINIMO_BYTES=8000     # el esquema con los cursos ya pesa más que esto
PG=/usr/lib/postgresql/16/bin

marca=$(date +%Y%m%d-%H%M)
mkdir -p "$DESTINO"
registro="$DESTINO/respaldo.log"
decir() { echo "[$(date +'%F %T')] $*" | tee -a "$registro"; }
fallar() { decir "FALLÓ: $1"; echo "fallo $(date +%F\ %T): $1" > "$DESTINO/estado"; exit 1; }

base="$DESTINO/empleo-$marca.dump"
sudo -u postgres "$PG/pg_dump" -Fc -d empleo > "$base" 2>>"$registro" || fallar "pg_dump no terminó"
tamano=$(stat -c%s "$base")
[ "$tamano" -ge "$MINIMO_BYTES" ] || fallar "la copia quedó en $tamano bytes, sospechosamente chica"
"$PG/pg_restore" --list "$base" > /dev/null 2>>"$registro" || fallar "la copia no se puede leer"
resumen=$(sudo -u postgres psql -X -d empleo -Atc "select (select count(*) from personas) || ' personas, ' || (select count(*) from cursos) || ' cursos, ' || (select count(*) from empresas) || ' empresas'" 2>>"$registro") || fallar "no pude leer el resumen"

tar czf "$DESTINO/config-$marca.tar.gz" -C / srv/empleo/.env etc/systemd/system/empleo.service etc/nginx/sites-available/empleo \
  etc/cron.d/respaldo-empleo usr/local/bin/respaldo-empleo.sh 2>>"$registro" || fallar "no pude guardar la configuración"

# se borran las más viejas, solo de esta carpeta
for tipo in 'empleo-*.dump' 'config-*.tar.gz'; do
  find "$DESTINO" -maxdepth 1 -name "$tipo" -printf '%f\n' | sort -r | tail -n +$((CONSERVAR + 1)) | while read -r viejo; do rm -f "$DESTINO/$viejo"; done
done
decir "listo: $(basename "$base"), $(du -h "$base" | cut -f1), $resumen"
echo "ok $(date +%F\ %T) $(basename "$base") · $resumen · sin copia fuera del servidor" > "$DESTINO/estado"
