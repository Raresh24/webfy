# Style pack showcase

A site that uses every section and variant, rendered once with no pack (`classic`) and once per style pack.

```sh
# one-time: python3 -m venv <venv> && <venv>/bin/pip install playwright==1.63.0
pnpm --filter @webfy/tools showcase -- --out tools/showcase/out
PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers <venv>/bin/python -I tools/showcase/shoot.py \
  --out tools/showcase/out --forme /tmp/forme-atlas
```

`shoot.py` writes the placeholder media, serves each site folder on its own port, and writes to `out/shots/`:
`<id>-desktop.png`, `<id>-mobile.png`, `<id>-about-desktop.png`, `<id>-404.png`, `<id>-sent.png` (when the site has a form), `<id>-top.png` (fresh 1280x800 viewport shot every run) and
`compare-<id>.png` (Forme cover left, Webfy right). `--crop-top` is a deprecated no-op. Python needs Playwright 1.63.0 in a venv. `out/` is git-ignored.
