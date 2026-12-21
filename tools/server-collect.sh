#!/usr/bin/env bash
# Collects outage groups of buildings on a home server in Ukraine: Zhytomyr and Poltava, whose
# operators do not answer GitHub's servers. Starts with the computer, so it works whenever there is
# power, continues where it stopped, and saves what it found to the `houses-cache` branch every half hour.
#
#   bash server-collect.sh install     set everything up (asks for sudo once)
#   bash server-collect.sh status      what it is doing and how much it has found
#   bash server-collect.sh uninstall   stop and remove it
#
# One request at a time, half a second to a second apart: the server and the connection barely notice.
set -uo pipefail

HOME_DIR=${KOLY_HOME:-$HOME/koly-collector}
REPO_HTTPS=${KOLY_REPO_HTTPS:-https://github.com/vkardin/koly.git}
REPO_SSH=${KOLY_REPO_SSH:-git@github.com:vkardin/koly.git}
CRAWLERS=${KOLY_CRAWLERS:-"poltava zhytomyr"}
SLICE=${KOLY_SLICE_HOURS:-0.5}
UNIT=koly-collector
KEY=$HOME_DIR/github-key
CODE=$HOME_DIR/koly
CACHE=$HOME_DIR/cache
PUSH=$HOME_DIR/saved
export PATH="$HOME/.local/bin:$PATH"
export GIT_SSH_COMMAND="ssh -i $KEY -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new -o ConnectTimeout=20"

say() { echo "$(date '+%d.%m %H:%M') $*"; }

update_code() {
  if [ -d "$CODE/.git" ]; then
    git -C "$CODE" fetch -q --depth 1 origin main && git -C "$CODE" reset -q --hard FETCH_HEAD
  else
    git clone -q --depth 1 -b main "$REPO_HTTPS" "$CODE"
  fi || return 1
  local want
  want=$(cat "$CODE/data/requirements.txt" "$CODE/data/houses/requirements.txt" | sha256sum | cut -d' ' -f1)
  if [ "$(cat "$HOME_DIR/requirements.stamp" 2>/dev/null)" != "$want" ]; then
    [ -d "$HOME_DIR/venv" ] || uv venv -q --python 3.13 "$HOME_DIR/venv" || return 1
    uv pip install -q --python "$HOME_DIR/venv/bin/python" -r "$CODE/data/requirements.txt" -r "$CODE/data/houses/requirements.txt" || return 1
    echo "$want" > "$HOME_DIR/requirements.stamp"
  fi
}

py() { (cd "$CODE/data" && "$HOME_DIR/venv/bin/python" "$@"); }

saved_copy() {  # the newest houses-cache in $PUSH
  [ -d "$PUSH/.git" ] || { git init -q "$PUSH" && git -C "$PUSH" remote add origin "$REPO_SSH"; } || return 1
  git -C "$PUSH" fetch -q --depth 1 origin houses-cache && git -C "$PUSH" checkout -q -f --detach FETCH_HEAD && git -C "$PUSH" clean -qfd
}

merge_in() {  # what is on GitHub into our own cache; the newest answer of each address wins
  local mine=$CACHE/$1.json.gz theirs=$PUSH/cache/$1.json.gz
  # The power may have gone in the middle of writing: a broken file is dropped.
  [ -f "$mine" ] && ! gzip -t "$mine" 2>/dev/null && { say "$1: the local copy is broken, taking GitHub's"; rm -f "$mine"; }
  [ -f "$theirs" ] || return 0
  if [ -f "$mine" ]; then py -m houses.local --cache "$CACHE" --crawler "$1" --merge "$theirs" >/dev/null; else cp "$theirs" "$mine"; fi
}

save() {
  local c=$1 attempt
  for attempt in 1 2 3 4 5; do
    saved_copy && merge_in "$c" && mkdir -p "$PUSH/cache" && cp "$CACHE/$c.json.gz" "$PUSH/cache/" || { sleep $((attempt * 20)); continue; }
    git -C "$PUSH" add cache
    git -C "$PUSH" diff --cached --quiet && return 0
    git -C "$PUSH" -c user.name=vKardin -c user.email=63503018+vkardin@users.noreply.github.com commit -q -m "houses: $c"
    git -C "$PUSH" push -q origin HEAD:refs/heads/houses-cache && { say "$c: saved to GitHub"; return 0; }
    sleep $((attempt * 20))
  done
  say "$c: could not save now, will try again later; nothing is lost"
  return 1
}

run() {
  mkdir -p "$CACHE"
  # After a blackout the router comes up later than the server.
  until curl -fsS -m 15 -o /dev/null https://github.com; do sleep 60; done
  while :; do
    update_code || { say "could not update, trying again in 10 minutes"; sleep 600; continue; }
    saved_copy || true
    local left=0 c out
    for c in $CRAWLERS; do
      merge_in "$c"
      out=$(py -m houses.local --cache "$CACHE" --crawler "$c" --hours "$SLICE" 2>"$HOME_DIR/$c.log" | tail -1)
      say "$c: ${out:-failed: $(tail -1 "$HOME_DIR/$c.log" | cut -c1-200)}"
      [ -f "$CACHE/$c.json.gz" ] && save "$c"
      # Something was looked up and there is more: go on at once.
      if echo "$out" | "$HOME_DIR/venv/bin/python" -c '
import json, sys
s = json.loads(sys.stdin.read() or "{}"); r = s.get("run", {}); good = sum(v for k, v in r.items() if k not in ("error", "refused"))
sys.exit(0 if good and sum(r.values()) < s.get("todo", 0) else 1)' 2>/dev/null; then left=1; fi
    done
    if [ "$left" = 0 ]; then
      say "nothing more for now, looking again in 6 hours"
      sleep 21600
    fi
  done
}

install_all() {
  local tool
  for tool in git curl ssh-keygen systemctl; do
    command -v "$tool" >/dev/null || { echo "Нужна программа $tool: sudo apt install git curl openssh-client"; exit 1; }
  done
  mkdir -p "$HOME_DIR"
  [ "$(readlink -f "$0")" = "$HOME_DIR/server-collect.sh" ] || cp "$0" "$HOME_DIR/server-collect.sh"
  command -v uv >/dev/null || { echo "Ставлю uv (Python для сборщика, система не меняется)…"; curl -LsSf https://astral.sh/uv/install.sh | sh >/dev/null || exit 1; }
  echo "Скачиваю код…"
  update_code || { echo "Не получилось скачать код или библиотеки, проверьте интернет."; exit 1; }
  [ -f "$KEY" ] || ssh-keygen -q -t ed25519 -N "" -C "koly-collector@$(hostname)" -f "$KEY"
  if ! can_save; then
    echo
    echo "Осталось разрешить серверу сохранять найденное. Откройте"
    echo "    https://github.com/vkardin/koly/settings/keys/new"
    echo "вставьте в поле Key эту строку, отметьте «Allow write access» и нажмите Add key:"
    echo
    cat "$KEY.pub"
    echo
    until can_save; do read -rp "Готово? Нажмите Enter… " _ </dev/tty || exit 1; done
  fi
  echo "Доступ есть. Включаю службу…"
  sudo tee "/etc/systemd/system/$UNIT.service" >/dev/null <<UNITFILE
[Unit]
Description=Koly Ye: collects outage groups of buildings
After=network-online.target
Wants=network-online.target

[Service]
User=$(id -un)
Environment=HOME=$HOME
ExecStart=/usr/bin/env bash $HOME_DIR/server-collect.sh run
Restart=always
RestartSec=120
Nice=15
IOSchedulingClass=idle
MemoryMax=1500M

[Install]
WantedBy=multi-user.target
UNITFILE
  sudo systemctl daemon-reload && sudo systemctl enable -q "$UNIT" && sudo systemctl restart "$UNIT" || exit 1
  echo "Готово: сборщик работает и сам запускается вместе с сервером."
  echo "Посмотреть, как дела:  bash $HOME_DIR/server-collect.sh status"
}

can_save() {  # may we write? (asks GitHub, changes nothing)
  [ -d "$PUSH/.git" ] || { git init -q "$PUSH" && git -C "$PUSH" remote add origin "$REPO_SSH"; }
  saved_copy 2>/dev/null && git -C "$PUSH" push -q --dry-run origin HEAD:refs/heads/houses-cache 2>/dev/null
}

status() {
  systemctl is-active -q "$UNIT" && echo "Сборщик работает." || echo "Сборщик сейчас не запущен."
  local c
  for c in $CRAWLERS; do
    [ -f "$CACHE/$c.json.gz" ] && py - "$c" "$CACHE/$c.json.gz" <<'P'
import gzip, json, sys
d = json.load(gzip.open(sys.argv[2])); g = sum(1 for e in d.values() if e.get("g"))
print(f"{sys.argv[1]}: проверено адресов {len(d)}, очередь найдена у {g}")
P
  done
  journalctl -u "$UNIT" -n 12 --no-pager -o cat 2>/dev/null
}

uninstall() {
  sudo systemctl disable -q --now "$UNIT" 2>/dev/null
  sudo rm -f "/etc/systemd/system/$UNIT.service" && sudo systemctl daemon-reload
  echo "Служба удалена. Папку $HOME_DIR можно удалить, а ключ koly-collector убрать на https://github.com/vkardin/koly/settings/keys"
}

case "${1:-}" in
  install) install_all ;;
  run) run ;;
  status) status ;;
  uninstall) uninstall ;;
  once) mkdir -p "$CACHE"; update_code && saved_copy && for c in $CRAWLERS; do merge_in "$c"; save "$c"; done ;;
  *) sed -n '2,11p' "$0"; exit 1 ;;
esac
