#!/usr/bin/env bash
# Rebuild Tauri's DMG with the "Copy the command" text file inside it.
#
#   bash src-tauri/tools/rebuild_dmg.sh <bundle dir>
#
# <bundle dir> is Tauri's output, e.g. target/release/bundle or
# target/aarch64-apple-darwin/release/bundle. It must hold the .app
# (bundle/macos/*.app) and the DMG Tauri made (bundle/dmg/*.dmg), which this
# replaces in place, keeping its name.
#
# Why: Tauri's DMG settings cannot add files, and a picture's text cannot be
# copied. This reruns the bundle_dmg.sh Tauri left in bundle/dmg with the same
# arguments Tauri passes (tauri-bundler 2.x, macos/dmg/mod.rs), plus the file.
#
# It never passes --skip-jenkins, which Tauri adds whenever CI=true: that flag
# skips the Finder step that applies the background and icon positions, so a
# DMG built by Tauri on CI has neither.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
src_tauri="$(dirname "$here")"
bundle="$(cd "${1:?usage: rebuild_dmg.sh <bundle dir>}" && pwd)"
dmg_dir="$bundle/dmg"
macos_dir="$bundle/macos"
script="$dmg_dir/bundle_dmg.sh"

fail() { echo "rebuild_dmg: $*" >&2; exit 1; }

[[ -f "$script" ]] || fail "no $script: build with the dmg bundle first"
shopt -s nullglob
dmgs=("$dmg_dir"/*.dmg)
apps=("$macos_dir"/*.app)
(( ${#dmgs[@]} == 1 )) || fail "expected one .dmg in $dmg_dir, found ${#dmgs[@]}"
(( ${#apps[@]} == 1 )) || fail "expected one .app in $macos_dir, found ${#apps[@]} (build the app bundle too)"
dmg="${dmgs[0]}"
app_name="$(basename "${apps[0]}")"

# Layout from the same files the background picture is drawn from.
conf="$src_tauri/tauri.conf.json"
extras="$src_tauri/dmg/extras.json"
get() { node -p "const c=require(process.argv[1]); $2" "$1"; }
product="$(get "$conf" 'c.productName')"
ax="$(get "$conf" 'c.bundle.macOS.dmg.appPosition.x')"
ay="$(get "$conf" 'c.bundle.macOS.dmg.appPosition.y')"
fx="$(get "$conf" 'c.bundle.macOS.dmg.applicationFolderPosition.x')"
fy="$(get "$conf" 'c.bundle.macOS.dmg.applicationFolderPosition.y')"
ww="$(get "$conf" 'c.bundle.macOS.dmg.windowSize.width')"
wh="$(get "$conf" 'c.bundle.macOS.dmg.windowSize.height')"
background="$src_tauri/$(get "$conf" 'c.bundle.macOS.dmg.background')"
text_name="$(get "$extras" 'c.textFile.name')"
tx="$(get "$extras" 'c.textFile.x')"
ty="$(get "$extras" 'c.textFile.y')"
text_file="$src_tauri/dmg/$text_name"

[[ -f "$background" ]] || fail "background not found: $background"
[[ -f "$text_file" ]] || fail "text file not found: $text_file"

args=(
  --volname "$product"
  --icon "$app_name" "$ax" "$ay"
  --app-drop-link "$fx" "$fy"
  --window-size "$ww" "$wh"
  --hide-extension "$app_name"
  --background "$background"
  --add-file "$text_name" "$text_file" "$tx" "$ty"
  --hide-extension "$text_name"
)
[[ -f "$dmg_dir/icon.icns" ]] && args+=(--volicon "$dmg_dir/icon.icns")

out="$dmg_dir/rebuild.$$.dmg"
trap 'rm -f "$out"' EXIT

# Finder's AppleScript step occasionally times out on a busy machine; retry it.
for attempt in 1 2 3; do
  rm -f "$out"
  if (cd "$macos_dir" && bash "$script" "${args[@]}" "$out" "$app_name"); then
    mv -f "$out" "$dmg"
    trap - EXIT
    echo "rebuilt $dmg"
    exit 0
  fi
  echo "rebuild_dmg: attempt $attempt failed" >&2
  sleep 5
done
fail "could not rebuild the DMG"
