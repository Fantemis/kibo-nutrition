#!/usr/bin/env bash
# Kibo private owner launcher. No external traffic or proxy changes here.
set -euo pipefail
umask 077
app="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
nodebin="${KIBO_NODE_BIN:-$app/.runtime/node24/bin/node}"
if [[ ! -x "$nodebin" ]]; then nodebin="$(command -v node || true)"; fi
[[ -x "$nodebin" && "$("$nodebin" -p 'process.versions.node.split(".")[0]')" == 24 ]] || { echo 'Node.js 24 requis. Indique son chemin avec KIBO_NODE_BIN.' >&2; exit 1; }
conf="${KIBO_LOCAL_CONFIG_DIR:-${XDG_CONFIG_HOME:-$HOME/.config}/kibo-local}"
fail(){ printf 'Kibo : %s\n' "$1" >&2; exit 1; }
[[ ! -L "$conf" ]] || fail 'dossier de configuration non sûr.'
mkdir -p -m 700 -- "$conf"
[[ -O "$conf" && "$(stat -c '%a' "$conf")" == 700 ]] || fail 'le dossier de configuration doit appartenir à ton compte et être en mode 700.'
export KIBO_OWNER_ORIGIN="${KIBO_OWNER_ORIGIN:-}"
export KIBO_GITHUB_CLIENT_ID="${KIBO_GITHUB_CLIENT_ID:-}"
if [[ -z "$KIBO_OWNER_ORIGIN" && -s "$conf/owner-origin" ]]; then IFS= read -r KIBO_OWNER_ORIGIN <"$conf/owner-origin"; fi
if [[ -z "$KIBO_GITHUB_CLIENT_ID" && -s "$conf/github-client-id" ]]; then IFS= read -r KIBO_GITHUB_CLIENT_ID <"$conf/github-client-id"; fi
if [[ -z "$KIBO_OWNER_ORIGIN" ]]; then
  [[ -t 0 ]] || fail 'KIBO_OWNER_ORIGIN HTTPS requis.'
  read -r -p 'Origine HTTPS privée de Kibo (sans / final) : ' KIBO_OWNER_ORIGIN
fi
"$nodebin" -e 'try{const u=new URL(process.env.KIBO_OWNER_ORIGIN);if(u.protocol!=="https:"||u.origin!==process.env.KIBO_OWNER_ORIGIN)process.exit(1)}catch{process.exit(1)}' || fail 'origine HTTPS invalide.'
if [[ -z "$KIBO_GITHUB_CLIENT_ID" ]]; then
  [[ -t 0 ]] || fail 'KIBO_GITHUB_CLIENT_ID requis.'
  read -r -p 'Client ID GitHub de Kibo : ' KIBO_GITHUB_CLIENT_ID
fi
[[ "$KIBO_GITHUB_CLIENT_ID" =~ ^[[:alnum:]_-]{4,128}$ ]] || fail 'Client ID invalide.'
if [[ -z "${KIBO_GITHUB_CLIENT_SECRET:-}" ]]; then
  [[ -t 0 ]] || fail 'Saisis le secret GitHub dans un terminal privé.'
  read -rs -p 'Secret GitHub de Kibo (masqué, jamais sauvegardé) : ' KIBO_GITHUB_CLIENT_SECRET; printf '\n'
fi
[[ -n "$KIBO_GITHUB_CLIENT_SECRET" ]] || fail 'secret OAuth manquant.'
export KIBO_GITHUB_CLIENT_SECRET
keys="$conf/vault-keys"
if [[ ! -e "$keys" && ! -L "$keys" ]]; then
  temp="$(mktemp "$conf/.keys.XXXXXX")"; trap 'rm -f -- "$temp"' EXIT
  "$nodebin" -e 'const {randomBytes}=require("node:crypto"); console.log(randomBytes(32).toString("hex"));console.log(randomBytes(32).toString("hex"))' >"$temp"
  # Atomic, no clobber: never replace an existing journal encryption key.
  ln -- "$temp" "$keys" 2>/dev/null || [[ -e "$keys" ]] || fail 'création des clés impossible.'
  rm -f -- "$temp"; trap - EXIT
fi
[[ -f "$keys" && ! -L "$keys" && -O "$keys" && "$(stat -c '%a' "$keys")" == 600 ]] || fail 'clés absentes ou permissions incorrectes ; aucune clé remplacée.'
mapfile -t pair <"$keys"
[[ "${#pair[@]}" == 2 && "${pair[0]}" =~ ^[[:xdigit:]]{64}$ && "${pair[1]}" =~ ^[[:xdigit:]]{64}$ ]] || fail 'clés invalides ; restaure ta sauvegarde, ne les régénère pas.'
export KIBO_SESSION_SECRET="${pair[0]}" KIBO_DATA_SECRET="${pair[1]}"
unset pair
export KIBO_AI_ENABLED=1 KIBO_PORT="${KIBO_PORT:-8766}"
printf 'Kibo privé • authentification GitHub • modèles locaux\n'
exec "$nodebin" "$app/server/start-local.cjs"
