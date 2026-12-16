# Development

Island Bar is a copy of first-party `omarchy.bar` plus the island overlay.
Edit this git repo, then copy into the live plugin directory. Omarchy rejects
symlinks inside plugin folders.

## Live copy

```bash
rsync -a --delete --exclude '.git' --exclude '.gitignore' \
  ./ ~/.config/omarchy/plugins/io.github.mscurtescu.island-bar/
omarchy plugin validate ~/.config/omarchy/plugins/io.github.mscurtescu.island-bar
omarchy bar use io.github.mscurtescu.island-bar
omarchy restart shell
```

Run rsync from the repository root. Saving under
`~/.config/omarchy/plugins/` often hot-reloads widgets; the bar Loader can
keep a cached `Bar.qml`, so restart the shell after bar changes.

## Tracking upstream

Engine source:

`$OMARCHY_PATH/shell/plugins/bar/`
https://github.com/basecamp/omarchy/tree/quattro/shell/plugins/bar

After `omarchy update`:

```bash
diff -u "$OMARCHY_PATH/shell/plugins/bar/Bar.qml" Bar.qml
diff -u "$OMARCHY_PATH/shell/plugins/bar/BarModel.js" BarModel.js
```

Keep the island wrapper, transparent window, and non-`required` host
properties. See `UPSTREAM.txt` for the Omarchy package this copy started from.

## Checks

```bash
./tests/run
```

`tests/run` runs the portable node tests and `omarchy plugin validate .` when
Omarchy is installed.

Alternatively use `task lint` and `task validate`. `task lint` runs both
`tests/bar-model.test.js` (layout helpers) and `tests/plugin.test.js`
(manifest/publish surface); `task validate` runs `omarchy plugin validate`.
These checks do not exercise `Bar.qml` or the islands in a live shell.

## Marketplace listing monitor

Check the marketplace catalog and registry for this plugin's current ID:

```bash
task listing:check
```

It fails if the listing is missing from the catalog or registry, if the ID is
in `retiredPluginIds`, if `omarchyCompat.status` is not `ready`, if
`omarchyCompat.issues` is non-empty, or if `upstreamCheckStatus` is `failed`.
Run it before releases and periodically (a weekly systemd user timer runs it
locally with `--notify`).

To install the units from a fresh checkout:

```bash
mkdir -p ~/.config/systemd/user
cat > ~/.config/systemd/user/island-bar-listing-monitor.service <<'EOF'
[Unit]
Description=Check Island Bar marketplace listing status
After=network-online.target

[Service]
Type=oneshot
ExecStart=/usr/bin/node %h/Projects/github.com/mscurtescu/omarchy-island-bar/tools/check-listing.js --notify
EOF
cat > ~/.config/systemd/user/island-bar-listing-monitor.timer <<'EOF'
[Unit]
Description=Weekly Island Bar marketplace listing check

[Timer]
OnCalendar=Mon *-*-* 09:00:00
RandomizedDelaySec=15m
Persistent=true
Unit=island-bar-listing-monitor.service

[Install]
WantedBy=timers.target
EOF
systemctl --user daemon-reload
systemctl --user enable --now island-bar-listing-monitor.timer
```

Check status and history:

```bash
systemctl --user status island-bar-listing-monitor.service
systemctl --user list-timers island-bar-listing-monitor.timer
journalctl --user -u island-bar-listing-monitor.service
```

## Pre-commit

[Lefthook](https://github.com/evilmartians/lefthook) runs those checks on
`git commit`. Pin is in `.mise.toml` (`lefthook` 2.1.12).

```bash
task setup
```

That runs `mise install` and `lefthook install`. On a brand-new clone, install mise tools first so `task` exists: `mise install && task setup`.

`lefthook.yml` calls `task lint` and `task validate` via `mise exec` so git
hooks see the pinned tools. Skip once with `LEFTHOOK=0 git commit`.

Beads git hooks run from the same Lefthook config (`bd hooks run …` on
pre-commit, post-merge, pre-push, post-checkout, and prepare-commit-msg).
Do **not** run `bd hooks install`: that writes `.git/hooks/` and would
replace Lefthook. With Dolt and `sync.remote` set, those Beads hooks skip
JSONL import/export and skip backup (avoids `index.lock` races with
`git fetch`). Issue sync is still `bd dolt push` / `bd dolt pull`.

## Tickets (Beads)

This repo uses [Beads](https://github.com/gastownhall/beads) (`bd`) with
embedded Dolt. Pin is in `.mise.toml` (`aqua:gastownhall/beads` 1.2.2).
Issue IDs use the `ib-` prefix.

```bash
task bd:ready
task bd:list
task bd:push    # bd dolt push → origin refs/dolt/data
task bd:pull
bd create "…"
bd update <id> --claim
bd close <id>
```

`bd prime` prints agent workflow context. Beads git hooks are driven by
Lefthook (see Pre-commit), not by `bd hooks install`.

`.beads/interactions.jsonl` is a local audit sidecar (close reasons, etc.).
It is gitignored; issue history lives in Dolt.

## Changelog

Record user-facing changes under `## [Unreleased]` in `CHANGELOG.md`.

## Plugin tooling

Adopted [tcballard/build-omarchy-plugins](https://github.com/tcballard/build-omarchy-plugins)
pinned at `v0.11.0` (`edc72aa`) for portable validation and release preflight.
Keep the toolkit checkout and agent skills outside the plugin repository —
Omarchy installs the whole repository.

```bash
git clone --branch v0.11.0 --depth 1 \
  https://github.com/tcballard/build-omarchy-plugins.git /tmp/opencode/build-omarchy-plugins
TOOLKIT=/tmp/opencode/build-omarchy-plugins

python3 "$TOOLKIT/skills/omarchy-plugin-test/scripts/validate_plugin.py" \
  --strict --publish --security .
python3 "$TOOLKIT/skills/omarchy-plugin-release/scripts/release_preflight.py" .
```

Scope notes:

- `validate_plugin.py` scans the whole checkout, including development docs and
  agent files. It reports advisory `agent-control-payload`,
  `agent-configuration-payload`, `qml-process`, and `qml-collected-input`
  capabilities for this repo; these are documented warnings, not findings.
- `Bar.qml` has one upstream `qml-shell-command` warning (the bar-off toggle
  check) kept for parity with `omarchy.bar`.
- Toolkit `v0.11.0` does not yet recognize `preview.gif`; the marketplace does.
  `preview.png` satisfies the toolkit preview check and `preview.gif` is the
  animated marketplace preview.
- `release_preflight.py` requires a clean tree, executable `tests/run`, a
  matching annotated tag (`--tag vX.Y.Z`), and a matching remote `HEAD`/tag.

Live shell checks still matter for QML and layout changes: use `tests/run`,
sync to the live plugin directory, restart the shell, and inspect
`quickshell log -p /usr/share/omarchy/shell`.
