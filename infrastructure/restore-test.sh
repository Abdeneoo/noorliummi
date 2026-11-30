#!/usr/bin/env bash
# Proves a backup can really be restored. Run as root: bash infrastructure/restore-test.sh [staging|prod]
# Restores the newest dump into a throw-away database (noorliummi_restore_test), counts tables and rows in a few key tables,
# then drops that database. It never touches the live databases or any other project's database.
set -euo pipefail
WHICH=${1:-prod}; HOME_DIR=/opt/noorliummi-prod; [ "$WHICH" = staging ] && HOME_DIR=/opt/noorliummi
T=noorliummi_restore_test
q() { sudo -u postgres psql -X -tA -v ON_ERROR_STOP=1 "$@"; }
f=$(ls -t "$HOME_DIR"/backups/noorliummi-*.dump* 2>/dev/null | head -1 || true)
[ -n "$f" ] || { echo "no backup found in $HOME_DIR/backups"; exit 1; }
echo "newest backup: $(basename "$f") ($(stat -c %s "$f") bytes, $(date -u -r "$f" +%F\ %T) UTC)"
work=$(mktemp -d); trap 'rm -rf "$work"; q -c "DROP DATABASE IF EXISTS $T" >/dev/null 2>&1 || true' EXIT
case "$f" in
  *.age) echo "this dump is age-encrypted: decrypt it with the private key (kept off this server) and run pg_restore by hand."; exit 2;;
  *) cp "$f" "$work/d.dump";;
esac
chmod 644 "$work/d.dump"; chmod 755 "$work"
q -c "DROP DATABASE IF EXISTS $T" >/dev/null; q -c "CREATE DATABASE $T" >/dev/null
sudo -u postgres pg_restore --no-owner --no-privileges --dbname="$T" "$work/d.dump"
echo "tables restored: $(q -d "$T" -c "SELECT count(*) FROM information_schema.tables WHERE table_schema='public'")"
for t in users athar_pages khatmas radio_stations; do n=$(q -d "$T" -c "SELECT count(*) FROM $t" 2>/dev/null || echo "-"); echo "  $t: $n rows"; done
echo "restore test OK ($(date -u +%F)); the test database is dropped now."
