# 3D artwork

`render.html` draws the name, braces and objects with WebGL. The letter and brace outlines are in `shapes.json`.

1. `python .github/profile/render/serve.py path/to/an/empty/folder`
2. Open <http://localhost:8792/render.html> and run `await shots()` in the browser console. It takes a few minutes and saves PNG frames to that folder.
3. Encode the frames with ffmpeg and ImageMagick:
   - `lockup-*` at 20 frames a second becomes `assets/hero.webp`. Its first frame is `assets/hero-still.webp`.
   - `readme-*` at 20 frames a second becomes `assets/system.webp`. One frame of it is `assets/system-still.webp`.
   - `ai-still`, `workflow-still`, `hub-still` and `phone-still` become the WebP files in `.github/profile/art/`. Run `build.py` afterwards.
   - The same stills, plus `system-still`, `browser-still` and `dash-still`, become the pictures in `media/` on the `gh-pages` branch.
   - `wide-*` and `tall-*` at 24 frames a second become the videos in `media/` on the `gh-pages` branch.
   - `python .github/profile/render/pack.py path/to/frames path/to/gh-pages/media` turns the `turn-*` frames into its `*.turn` files.
