#!/usr/bin/env bash
# Sync server-side parity.json / tests → pull latest → rebuild parity-board dist.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

REMOTE="${REMOTE:-origin}"
BRANCH="$(git rev-parse --abbrev-ref HEAD)"

if [[ "$BRANCH" != "master" ]]; then
  echo "Refusing to deploy from branch '$BRANCH' (expected master)" >&2
  exit 1
fi

# Local edits allowed to auto-commit + push (same as parity.json).
is_syncable_path() {
  local path="$1"
  if [[ "$path" == "parity.json" ]]; then
    return 0
  fi
  if [[ "$path" == *.test.ts || "$path" == *.test.js ]]; then
    return 0
  fi
  return 1
}

unexpected=()
sync_paths=()

while IFS= read -r line; do
  [[ -z "$line" ]] && continue
  path="${line:3}"
  if [[ "$path" == *" -> "* ]]; then
    path="${path##* -> }"
  fi
  if is_syncable_path "$path"; then
    sync_paths+=("$path")
  else
    unexpected+=("$line")
  fi
done < <(git status --porcelain --untracked-files=no)

if ((${#unexpected[@]} > 0)); then
  echo "Working tree has unexpected local changes; resolve them before deploy:" >&2
  printf '%s\n' "${unexpected[@]}" >&2
  exit 1
fi

sync_dirty=0
if ((${#sync_paths[@]} > 0)); then
  # Deduplicate paths (staged + unstaged can list the same file twice).
  mapfile -t sync_paths < <(printf '%s\n' "${sync_paths[@]}" | awk 'NF && !seen[$0]++')
  echo "Local syncable edits — committing and syncing to $REMOTE:"
  printf '  %s\n' "${sync_paths[@]}"
  git add -- "${sync_paths[@]}"
  git -c user.name="parity-board-bot" \
      -c user.email="parity-board-bot@users.noreply.github.com" \
      commit -m "Sync parity-board local edits [skip ci]"
  sync_dirty=1
fi

echo "Pulling latest from $REMOTE/$BRANCH"
git fetch "$REMOTE" "$BRANCH"
git pull --rebase "$REMOTE" "$BRANCH"

if [[ "$sync_dirty" -eq 1 ]] || [[ -n "$(git log "$REMOTE/$BRANCH"..HEAD --oneline)" ]]; then
  echo "Pushing local commits to $REMOTE"
  git push "$REMOTE" "HEAD:$BRANCH"
fi

echo "Installing root deps"
npm ci

echo "Building parity-board"
(
  cd parity-board
  npm ci
  npm run build
)

echo "Deploy complete"
