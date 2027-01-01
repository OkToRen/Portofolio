#!/bin/sh
# Rebuilds src/assets/oalith-parser.wasm and oalith-sync.wasm from a committed version of Oalith.
# Needs Rust with the wasm32-unknown-unknown target.
# usage: ./build.sh <path to the Oalith repo> [tag] [work folder]
set -eu
repo=$1 tag=${2:-v0.2.3} work=${3:-$(mktemp -d)}
here=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$work/build/oalith"
cp -r "$here/Cargo.toml" "$here/Cargo.lock" "$here/src" "$work/build/"
git -C "$repo" archive "$tag" Cargo.toml crates app/src-tauri/Cargo.toml | tar -x -C "$work/build/oalith"
# Making new IDs needs a source of randomness, which browsers don't hand to
# plain WebAssembly. These parts never make one, so that option stays off.
sed -i 's/, "v7"\]/]/' "$work/build/oalith/Cargo.toml"
cd "$work/build"
for part in parse:parser sync:sync; do
  cargo build --release --target wasm32-unknown-unknown --features "${part%%:*}"
  cp target/wasm32-unknown-unknown/release/oalith_parser.wasm "$here/../../src/assets/oalith-${part#*:}.wasm"
done
