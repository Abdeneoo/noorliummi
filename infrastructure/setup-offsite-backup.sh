#!/usr/bin/env bash
# One-time setup of the off-site backup copy (Google Drive or any rclone storage). Run as root on the server:
#   bash infrastructure/setup-offsite-backup.sh
# What it does, and only this:
#   1) downloads the single rclone program (about 20 MB) into /opt/noorliummi/bin — not installed system-wide, no other project touched;
#   2) creates a random passphrase in secrets/backup.pass and SHOWS IT ONCE: write it down somewhere safe off this server —
#      without it the uploaded backups cannot be opened after losing the server;
#   3) asks rclone to link the storage. For Google Drive it prints a line to run on your own computer (rclone authorize "drive"),
#      you approve in your own browser, then paste the result here. Nothing is typed into any chat.
# After that, the daily backup uploads an encrypted copy by itself, for staging and production.
set -euo pipefail
V=v1.68.2; B=/opt/noorliummi/bin; S=/opt/noorliummi/secrets
install -d -m 755 -o noor -g noor "$B"
if [ ! -x "$B/rclone" ]; then
  tmp=$(mktemp -d); cd "$tmp"
  curl -fsSLO "https://downloads.rclone.org/$V/rclone-$V-linux-amd64.zip"; curl -fsSLO "https://downloads.rclone.org/$V/SHA256SUMS"
  grep "rclone-$V-linux-amd64.zip" SHA256SUMS | sha256sum -c -
  unzip -q "rclone-$V-linux-amd64.zip"; install -m 755 -o noor -g noor "rclone-$V-linux-amd64/rclone" "$B/rclone"; cd /; rm -rf "$tmp"
fi
if [ ! -f "$S/backup.pass" ]; then
  openssl rand -base64 33 > "$S/backup.pass"; chown noor:noor "$S/backup.pass"; chmod 600 "$S/backup.pass"
  echo; echo "=== Backup passphrase (shown once — keep a copy OFF this server) ==="; cat "$S/backup.pass"; echo "==="; echo
fi
[ -f "$S/rclone.conf" ] || { touch "$S/rclone.conf"; chown noor:noor "$S/rclone.conf"; chmod 600 "$S/rclone.conf"; }
echo "Now link the storage: choose a new remote named exactly  offsite  (type: drive, scope: drive.file)."
runuser -u noor -- "$B/rclone" --config "$S/rclone.conf" config
runuser -u noor -- "$B/rclone" --config "$S/rclone.conf" lsd offsite: >/dev/null && echo "storage linked."
for h in /opt/noorliummi-prod; do install -d -m 755 -o noor -g noor "$h/bin"; ln -sf "$B/rclone" "$h/bin/rclone"; for f in backup.pass rclone.conf; do ln -sf "$S/$f" "$h/secrets/$f"; done; done
echo "done. Test now with: systemctl start noorliummi-prod-backup.service && journalctl -u noorliummi-prod-backup.service -n 4 --no-pager -o cat"
echo "To open a downloaded copy later: openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass file:backup.pass -in FILE.dump.enc -out FILE.dump"
