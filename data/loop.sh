#!/usr/bin/env bash
# One long run of the data workflow: fetches and publishes schedules every few minutes
# until the time budget is spent, then the workflow starts the next run itself.
# Runs entirely on GitHub, so it keeps working when nobody's computer is on.
#
# Usage: data/loop.sh MINUTES INTERVAL_MINUTES   (from the repository root)
set -uo pipefail

budget=${1:-330}
interval=${2:-10}
root=$(pwd)
deadline=$(( $(date +%s) + budget * 60 ))
started_on=$(git rev-parse HEAD)
failures=0

prepare_site() {
  # A named ref, not FETCH_HEAD: FETCH_HEAD is kept per worktree.
  git fetch -q --depth 1 origin +refs/heads/gh-pages:refs/remotes/origin/gh-pages || return 1
  if [ -e site/.git ]; then
    git -C site reset -q --hard origin/gh-pages && git -C site clean -qfd
  else
    git worktree add -q -B gh-pages site origin/gh-pages
  fi
}

publish() {
  (
    cd site || exit 1
    git add -A
    if git diff --cached --quiet; then
      echo "No changes to publish."
      exit 0
    fi
    git -c user.name="github-actions[bot]" \
        -c user.email="41898282+github-actions[bot]@users.noreply.github.com" \
        commit -q -m "data: update schedules"
    git push -q origin HEAD:gh-pages
  )
}

collect_once() {
  prepare_site || return 1
  (cd data && python run.py --site ../site) || return 1
  cp -r web/. site/
  publish
}

while :; do
  iteration_start=$(date +%s)
  echo "::group::Collect $(date -u +%H:%M)"
  ok=0
  for attempt in 1 2 3; do
    if collect_once; then ok=1; break; fi
    # Usually a push race with the house map: take the new gh-pages and try again.
    echo "Attempt $attempt failed, retrying."
    sleep $(( attempt * 20 ))
  done
  if [ "$ok" = 1 ]; then
    failures=0
    (cd data && python monitor.py --site ../site) || true
  else
    failures=$(( failures + 1 ))
    if [ "$failures" -ge 3 ]; then
      (cd data && python monitor.py --workflow-failed "$RUN_URL") || true
      failures=0
    fi
  fi
  echo "::endgroup::"

  # New code on main: end this run so the next one starts with it.
  latest=$(git ls-remote origin refs/heads/main | cut -f1)
  if [ -n "$latest" ] && [ "$latest" != "$started_on" ]; then
    echo "main moved to $latest, handing over to a fresh run."
    break
  fi

  next=$(( iteration_start + interval * 60 ))
  if [ "$next" -ge "$deadline" ]; then break; fi
  now=$(date +%s)
  [ "$next" -gt "$now" ] && sleep $(( next - now ))
done
cd "$root"
