#!/bin/sh
# Install the swipe-graph skill:
#   curl -fsSL https://raw.githubusercontent.com/shinyobjectz/raea-skills/main/skills/swipe-graph/install.sh | sh
# It goes to ~/.claude/skills/swipe-graph (SKILLS_DIR=... for another agent's folder, e.g. ~/.codex/skills or
# ~/.agents/skills), and a `swipe` command goes to ~/.local/bin (BIN_DIR=...). Needs Node 18+, curl and tar.
set -eu
REF="${REF:-main}"
SKILLS_DIR="${SKILLS_DIR:-$HOME/.claude/skills}"
BIN_DIR="${BIN_DIR:-$HOME/.local/bin}"

command -v node >/dev/null 2>&1 || { echo "swipe-graph needs Node 18 or newer: https://nodejs.org" >&2; exit 1; }
major=$(node -p 'process.versions.node.split(".")[0]')
[ "$major" -ge 18 ] || { echo "swipe-graph needs Node 18 or newer (this is $(node --version))" >&2; exit 1; }

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
curl -fsSL "https://codeload.github.com/shinyobjectz/raea-skills/tar.gz/$REF" | tar -xz -C "$tmp"
src=$(find "$tmp" -maxdepth 3 -type d -path '*/skills/swipe-graph' | head -n 1)
[ -n "$src" ] || { echo "swipe-graph isn't in raea-skills@$REF" >&2; exit 1; }

mkdir -p "$SKILLS_DIR" "$BIN_DIR"
rm -rf "${SKILLS_DIR:?}/swipe-graph"
cp -R "$src" "$SKILLS_DIR/swipe-graph"
cat > "$BIN_DIR/swipe" <<EOF
#!/bin/sh
exec node "$SKILLS_DIR/swipe-graph/tools/swipe.mjs" "\$@"
EOF
chmod +x "$BIN_DIR/swipe"

echo "swipe-graph installed in $SKILLS_DIR/swipe-graph"
case ":$PATH:" in *":$BIN_DIR:"*) ;; *) echo "add $BIN_DIR to PATH to run \`swipe\` (or call node $SKILLS_DIR/swipe-graph/tools/swipe.mjs)";; esac
echo "next: swipe login   (a raea Pro or Studio sign-in; RAEA_TOKEN works where nobody can press a link)"
