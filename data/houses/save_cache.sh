#!/usr/bin/env bash
# Puts one crawler's cache (cache-branch/cache/<id>.json.gz) on the `houses-cache` branch.
# Other jobs push their own files meanwhile: take the newest branch and add only ours, merged with
# what is there (a computer in Ukraine may have saved answers of the same directory).
set -uo pipefail
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
push="${RUNNER_TEMP:-/tmp}/push"
for attempt in 1 2 3 4 5 6 7 8; do
  rm -rf "$push"; git worktree prune
  if git fetch -q --depth 1 origin houses-cache; then
    git worktree add -q --detach "$push" FETCH_HEAD
  else
    git worktree add -q --orphan -b "houses-cache-$attempt" "$push"
  fi
  mkdir -p "$push/cache"
  for c in "$@"; do
    [ -f "cache-branch/cache/$c.json.gz" ] || continue
    if [ -f "$push/cache/$c.json.gz" ]; then
      (cd data && python -m houses.local --cache ../cache-branch/cache --crawler "$c" --merge "$push/cache/$c.json.gz")
    fi
    cp "cache-branch/cache/$c.json.gz" "$push/cache/"
  done
  git -C "$push" add cache
  if git -C "$push" diff --cached --quiet; then exit 0; fi
  git -C "$push" commit -q -m "houses: $*"
  git -C "$push" push -q origin HEAD:refs/heads/houses-cache && exit 0
  sleep $(( attempt * 5 ))
done
exit 1
