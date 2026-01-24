# Electron Icons

Generate common Electron app icon PNG sizes from a single source image.

## Features
- Supports png/svg/jpg/jpeg/webp sources (transparency preserved).
- Generates multiple sizes at once: 16, 24, 32, 48, 64, 72, 96, 128, 256, 512, 1024.
- Lets you choose an output folder; defaults to creating `electron-icons` beside the source file.

## Usage
1. Open the Command Palette (Ctrl/Cmd+Shift+P) and run `Generate Electron Icons`.
2. Pick a source image.
3. Pick an output folder (or accept the default).
4. Wait for the notification. The output folder will contain files like `icon-<size>x<size>.png`.

## Configuration
- `electron-icons.filenameTemplate`: Output filename template. Use `{size}` as a placeholder, default `icon-{size}x{size}.png`.
- `electron-icons.sizesInput`: Sizes to generate, pipe-separated, e.g. `16|32|128`. Empty/invalid falls back to defaults `16|24|32|48|64|72|96|128|256|512|1024`.

## Notes
- Generated PNGs are suitable for Electron / electron-builder multi-platform packaging.
- Unsupported formats prompt an error; use png/svg/jpg/jpeg/webp instead.
