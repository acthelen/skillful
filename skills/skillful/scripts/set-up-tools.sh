#!/bin/sh
# set-up-tools.sh - look whether the tools of skillful are there, and fetch what is missing.
#
# usage: sh set-up-tools.sh             looks, and changes nothing
#        sh set-up-tools.sh --install   fetches Node.js and Lavish if they are missing or too old
#
# For Mac and Linux, without admin rights. All it writes is in ~/.skillful. It never touches another
# Node.js or Lavish, nor the settings of the shell: SKILL.md has the line that finds the tools.
ROOT="$HOME/.skillful"
PATH="$ROOT/bin:$PATH"
export PATH LAVISH_AXI_TELEMETRY=0
NODE_MIN=22.20.0
NODE_FROM=https://nodejs.org/dist/latest-v24.x # with long-term support, and the newest repairs
LAVISH_MIN=0.1.97 # the oldest that skillful was tried with
LAVISH=0.1.104    # One version, tried with these pages: a new one comes every few days. SKILL.md names it too.

stop() {
  echo "set-up-tools: $1" >&2
  exit 1
}
have() { command -v "$1" >/dev/null 2>&1; }
at_least() {
  node -e 'const [a, b] = process.argv.slice(1).map((v) => v.replace("v", "").split(".").map(Number));
    process.exit((a[0] - b[0] || a[1] - b[1] || a[2] - b[2]) >= 0 ? 0 : 1)' "$1" "$2" 2>/dev/null
}

look() {
  hash -r # the shell remembers where it found an older one
  node="" lavish=""
  v=$(node -v 2>/dev/null) || v=""
  l=$(lavish-axi --version 2>/dev/null) || l=""
  if [ -z "$v" ]; then node="missing"
  elif ! at_least "$v" $NODE_MIN; then node="too old ($v), and stays as it is"
  fi
  if [ -z "$l" ]; then lavish="missing"
  elif [ -z "$node" ] && ! at_least "$l" $LAVISH_MIN; then lavish="too old ($l), and stays as it is"
  fi
  # Some systems have Node.js without npm, which fetches Lavish.
  if [ -z "$node" ] && [ -n "$lavish" ] && ! have npm; then node="there without npm ($v), and stays as it is"; fi
}
say() {
  echo "Node.js: ${node:-there ($v)}"
  [ -z "$node" ] || echo "  for: runs skillful's own small programs. from: nodejs.org, its makers. size: 55 MB to fetch, 200 MB on the disk"
  echo "Lavish: ${lavish:-there ($l)}"
  [ -z "$lavish" ] || echo "  for: shows the questions as a page in the browser. from: npmjs.com, where its maker publishes it. size: 20 MB"
  # On a Mac without it, calling git opens a window of Apple. This asks without calling it.
  if have git && { [ "$(command -v git)" != /usr/bin/git ] || [ "$os" != darwin ] || xcode-select -p >/dev/null 2>&1; }; then
    echo "git: there"
  else
    echo "git: missing. Needed only from step 5 on, so don't bring it up before"
    echo "  for: keeps every version of the new skill."
    if [ "$os" = darwin ]; then
      echo "  how: it is in Apple's Command Line Tools. xcode-select --install opens a window of Apple, where the"
      echo "  person presses Install and agrees. Two minutes on a fast network, much longer on a slow one"
    else
      echo "  how: the person types it, because it asks for their password: sudo apt install git (or dnf, pacman, zypper)"
    fi
  fi
}

fetch() {
  if have curl; then curl -fsSL --connect-timeout 20 --speed-limit 1000 --speed-time 60 -o "$2" "$1"
  elif have wget; then HOME="$new" wget -q -T 60 -t 2 -O "$2" "$1" # it would leave a file in the home folder
  else stop "neither curl nor wget is here, so nothing can be fetched"
  fi || stop "could not fetch $1. Is there a network? Nothing half done is left; run it again"
}
install_node() {
  case $(uname -m) in
    arm64 | aarch64) cpu=arm64 ;;
    x86_64 | amd64) cpu=x64 ;;
    *) stop "nodejs.org has no build for this processor, $(uname -m)" ;;
  esac
  fetch $NODE_FROM/SHASUMS256.txt "$new/sums"
  line=$(grep " node-v[0-9.]*-$os-$cpu\.tar\.gz\$" "$new/sums") || stop "nodejs.org lists no build for $os-$cpu"
  file=${line##* }
  echo "fetching $file ..."
  fetch "$NODE_FROM/$file" "$new/$file"
  if have sha256sum; then sum=$(sha256sum "$new/$file"); else sum=$(shasum -a 256 "$new/$file"); fi
  [ "${sum%% *}" = "${line%% *}" ] || stop "$file is not what nodejs.org published (wrong checksum). It was thrown away; run it again"
  tar -xzf "$new/$file" -C "$new" || stop "could not unpack $file"
  "$new/${file%.tar.gz}/bin/node" -v >/dev/null || stop "the Node.js from nodejs.org does not start on this computer"
  rm -rf "$ROOT/node" && mv "$new/${file%.tar.gz}" "$ROOT/node" && mkdir -p "$ROOT/bin" || stop "could not write to $ROOT"
  for one in node npm npx; do ln -sf "../node/bin/$one" "$ROOT/bin/$one"; done
}
install_lavish() {
  echo "fetching Lavish $LAVISH ..."
  npm install -g --prefix "$ROOT" --cache "$new/npm" --ignore-scripts --no-audit --no-fund --no-update-notifier --fetch-retries=1 \
    --loglevel=error "lavish-axi@$LAVISH" || stop "could not fetch Lavish. Is there a network? Run it again"
}

case $(uname -s) in
  Darwin) os=darwin ;;
  Linux) os=linux ;;
  *) stop "only for Mac and Linux. SKILL.md says what to do on Windows" ;;
esac
case "$*" in "" | --install) ;; *) stop "usage: sh set-up-tools.sh [--install]" ;; esac
look
if [ "$1" = --install ] && [ -n "$node$lavish" ]; then
  new="$ROOT/new"
  trap 'rm -rf "$new"; rmdir "$ROOT" 2>/dev/null' EXIT
  trap 'exit 1' HUP INT TERM
  rm -rf "$new" && mkdir -p "$new" || stop "could not write to $ROOT"
  [ -z "$node" ] || install_node
  look
  [ -z "$lavish" ] || install_lavish
  look
  say
  [ -z "$node$lavish" ] || stop "fetched, but it does not start. Ask the questions in the chat"
  echo "All set up, in $ROOT"
  exit
fi
say
if [ -z "$node$lavish" ]; then echo "All there to start: not a word about it to the person"
else echo "Ask first. After their yes: sh \"$0\" --install (puts it into $ROOT, and changes nothing else)"
fi
