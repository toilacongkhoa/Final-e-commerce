#!/usr/bin/env bash
# Installed outside the checkout. The server never executes a downloaded deploy script.
set -euo pipefail
umask 077
root="$HOME/services/final-e-commerce"
cd "$root"
repo=toilacongkhoa/Final-e-commerce
remote="https://github.com/$repo.git"
state="$root/auto-deploy"
exec 9>"$state/lock"
flock -n 9 || exit 0

main_sha() {
  timeout 25 git ls-remote --exit-code "$remote" refs/heads/main | cut -f1
}
github() {
  curl -fsS --max-time 15 "https://api.github.com/repos/$repo/actions/$1"
}
compose() {
  docker compose -f "$1/compose.sandbox.yml" "${@:2}"
}
sha=$(main_sha)
[[ $sha =~ ^[0-9a-f]{40}$ ]] || exit 1
[[ $(cat app/REVISION) != "$sha" ]] || exit 0
# Back off after a failed run without delaying a newer commit.
if [[ -f "$state/idle" ]] && [[ $(cat "$state/idle") == "$sha" ]] &&
  (( $(date +%s) - $(stat -c %Y "$state/idle") < 240 )); then exit 0; fi

# Accept only this repository's own push/manual run on the exact tip of main.
run=$(github "workflows/deploy.yml/runs?branch=main&head_sha=$sha&per_page=10" |
  jq -r --arg sha "$sha" --arg repo "$repo" '
    [.workflow_runs[] | select(.head_sha == $sha and .head_branch == "main"
      and .head_repository.full_name == $repo
      and (.event == "push" or .event == "workflow_dispatch"))][0]
      | if .status == "in_progress" then .id elif .status == "completed" then "finished" else empty end')
if [[ $run == finished ]]; then echo "$sha" > "$state/idle"; fi
[[ $run =~ ^[0-9]+$ ]] || exit 0
ready() {
  github "runs/$run/jobs" | jq -e --arg sha "$sha" '
    any(.jobs[]; .head_sha == $sha and .name == "verify" and .conclusion == "success")
    and any(.jobs[]; .head_sha == $sha and .name == "deploy" and .status == "in_progress")' >/dev/null
}
ready || exit 0
echo "Preparing main $sha (Actions $run)"
gitcache="$state/source.git"
[[ -d "$gitcache" ]] || git init --bare -q "$gitcache"
git --git-dir="$gitcache" fetch --quiet --no-tags --depth=1 "$remote" refs/heads/main
[[ $(git --git-dir="$gitcache" rev-parse FETCH_HEAD) == "$sha" ]] || exit 0

stage=$(mktemp -d "$root/.release.XXXXXXXX")
cleanup() {
  if [[ -d $stage ]]; then rm -r -- "$stage"; fi
}
trap cleanup EXIT
git --git-dir="$gitcache" archive "$sha" package.json package-lock.json client server shared | tar -x -C "$stage"
mkdir -p "$state/npm-cache"
# No SSH credentials, Docker socket, service configuration or database in the build.
docker run --rm --cap-drop ALL --security-opt no-new-privileges \
  -v "$stage:/app" -v "$state/npm-cache:/home/node/.npm" -w /app glowlab-node sh -ec '
    npm ci --no-audit --no-fund --prefer-offline
    node node_modules/prisma/build/index.js generate --schema=server/prisma/schema.prisma
    npm run build -w client
    test -s client/dist/index.html
  '
# Keep trusted host files outside the Git archive and do not follow build-created links.
for path in .env .env.seed compose.sandbox.yml deploy REVISION; do
  [[ ! -e "$stage/$path" && ! -L "$stage/$path" ]] || exit 1
done
for path in server node_modules client client/dist shared; do
  [[ -d "$stage/$path" && ! -L "$stage/$path" ]] || exit 1
done
cp -a app/compose.sandbox.yml app/deploy "$stage/"
if [[ -f app/.env.seed ]]; then cp -p app/.env.seed "$stage/"; fi
sed '/^GLOWLAB_REVISION=/d' app/.env > "$stage/.env"
printf 'GLOWLAB_REVISION=%s\n' "$sha" >> "$stage/.env"
printf '%s\n' "$sha" > "$stage/REVISION"
[[ $(main_sha) == "$sha" ]] && ready || { echo "Superseded or cancelled, skipping $sha"; exit 0; }
compose "$stage" run --rm --no-deps -T api node ../node_modules/prisma/build/index.js migrate deploy

# Keep the old bind mounts alive until the new build is ready to start.
start_api() {
  compose app up -d --no-deps --no-build --force-recreate api
}
healthy() {
  for attempt in {1..30}; do
    if curl -fs --max-time 3 http://127.0.0.1:8517/api/health |
      jq -e --arg sha "$sha" '.status == "ok" and .revision == $sha' >/dev/null &&
      curl -fs --max-time 3 http://127.0.0.1:8517/ -o /dev/null; then
      return 0
    fi
    sleep 1
  done
  return 1
}
if [[ -d previous ]]; then
  [[ -f previous/REVISION && -f previous/compose.sandbox.yml ]] || exit 1
  rm -r -- previous
fi
mv app previous
if ! mv "$stage" app; then mv previous app; exit 1; fi
if start_api && healthy; then
  echo "Deployed $sha"
else
  echo "Health check failed for $sha. Restoring previous application." >&2
  mv app "$stage"
  mv previous app
  start_api
  exit 1
fi
