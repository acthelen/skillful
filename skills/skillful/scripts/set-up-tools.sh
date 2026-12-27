#!/bin/sh
# set-up-tools.sh - look whether Node.js and git are there, and set up Node.js if it is missing.
#
# usage: sh set-up-tools.sh             looks, and changes nothing
#        sh set-up-tools.sh --install   sets up Node.js if it is missing or too old
#
# For Mac and Linux, without admin rights. Node.js comes where the person can use it for everything: with
# Homebrew, if that is there, or else from nodejs.org into ~/.local. What is there already stays as it is,
# and so do the settings of the shell. Lavish needs no set-up: npx fetches it.
KEEP="$HOME/.local/share/node24"
BIN="$HOME/.local/bin"
theirs=$PATH
PATH="$KEEP/bin:$PATH" # SKILL.md and the hook of create-skill-files.mjs look there too
NODE_MIN=22.20.0
NODE_FROM=https://nodejs.org/dist/latest-v24.x # with long-term support, and the newest repairs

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
  node=""
  v=$(node -v 2>/dev/null) || v=""
  if [ -z "$v" ]; then node="missing"
  elif ! at_least "$v" $NODE_MIN; then node="too old ($v), and stays as it is"
  elif ! have npx; then node="there without npx ($v), and stays as it is"
  fi
}
say() {
  echo "Node.js: ${node:-there ($v)}"
  if [ "$node" = missing ] && have brew; then echo "  for: runs skillful's own small programs and the page with the questions. from: Homebrew, which is here. size: 250 MB on the disk"
  elif [ -n "$node" ]; then echo "  for: runs skillful's own small programs and the page with the questions. from: nodejs.org, its makers. size: 55 MB to fetch, 200 MB on the disk"
  fi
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
  mkdir -p "$BIN" && mv "$new/${file%.tar.gz}" "$KEEP" || stop "could not write to $KEEP"
  [ "$node" = missing ] || return 0 # with links the person would get this one instead of their own
  for one in node npm npx; do ln -s "$KEEP/bin/$one" "$BIN/$one" 2>/dev/null; done # never over one that is there
}

case $(uname -s) in
  Darwin) os=darwin ;;
  Linux) os=linux ;;
  *) stop "only for Mac and Linux. SKILL.md says what to do on Windows" ;;
esac
case "$*" in "" | --install) ;; *) stop "usage: sh set-up-tools.sh [--install]" ;; esac
look
if [ "$1" = --install ] && [ -n "$node" ]; then
  if [ "$node" = missing ] && have brew; then brew install node || stop "Homebrew could not install Node.js"
  else
    [ ! -e "$KEEP" ] || stop "$KEEP is there already and does not work. It was not touched"
    mkdir -p "$HOME/.local/share" && new=$(mktemp -d "$KEEP.XXXXXX") || stop "could not write to $HOME/.local/share"
    trap 'rm -rf "$new"' EXIT
    trap 'exit 1' HUP INT TERM
    install_node
  fi
  look
  say
  [ -z "$node" ] || stop "fetched, but it does not start. Ask the questions in the chat"
  echo "All set up"
  case ":$theirs:" in *":$BIN:"*) exit ;; esac
  [ ! -L "$BIN/node" ] || echo "Tell them: node is in $BIN, where their own terminal doesn't look yet. If they want to use it there, you add one line to its settings"
  exit
fi
say
if [ -z "$node" ]; then echo "All there to start: not a word about it to the person"
else echo "Ask first. After their yes: sh \"$0\" --install"
fi
