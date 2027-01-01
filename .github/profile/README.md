# Profile artwork

The profile README is a stack of pictures in `assets/`, all on the same dark grid.

- `activity.py` draws `assets/activity.svg` and `assets/activity-small.svg` from the public contribution calendar. The workflow in `.github/workflows/activity.yml` runs it every day. `fonts.css` holds the three brand typefaces it embeds.
- Every other picture is drawn by `tools/readme.html` on the `gh-pages` branch, which shares the mark, colours and typefaces with the site. To redraw them, serve that branch locally and run `node tools/render.cjs http://127.0.0.1:8766 --readme path/to/this/branch/assets`.

Each picture has a `-small` version for narrow screens. The two that move also have `-still` versions for people who have motion turned off.
