# Style pack showcase

A site that uses every section and variant, rendered once with no pack (`classic`) and once per style pack.

```sh
pnpm --filter @webfy/tools showcase -- --out tools/showcase/out
PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers /home/user/pwvenv/bin/python -I tools/showcase/shoot.py \
  --out tools/showcase/out --forme /tmp/forme-atlas --crop-top
```

`shoot.py` writes the placeholder media, serves each site folder on its own port, and writes to `out/shots/`:
`<id>-desktop.png`, `<id>-mobile.png`, `<id>-about-desktop.png`, `<id>-top.png` (with `--crop-top`) and
`compare-<id>.png` (Forme cover left, Webfy right). Python needs Playwright 1.63.0 in a venv. `out/` is git-ignored.
