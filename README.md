# Block Wire

A small **browser demo** for dragging circuit-style blocks onto a square grid. Blocks snap to cells, cannot overlap, and you remove them by dragging them off the board.

## What you can build

- **Power** — Tap a placed power block on the grid to emit a **surge** into adjacent conductors.
- **Wire** — Carries surges to touching wires (undirected).
- **Directed wire** — Tap to rotate the arrow; surges follow the exit direction.
- **Bulb** — Lights up when a surge reaches it (longer “active” glow than wires).
- **Pulse director** — Directed wire that can arm periodic auto-pulses (tap to rotate / cycle modes).

Surges propagate step-by-step along valid connections; editing the grid (add, move, delete, rotate) does not cancel surges already in flight.

## Tech stack

Plain **HTML**, **CSS**, and **JavaScript** — no bundler or package manager required.

## Run locally

1. Clone or download this repository.
2. Open `index.html` in a modern browser, **or** serve the folder with any static file server, for example:

   ```bash
   npx --yes serve .
   ```

   Then open the URL shown in the terminal (often `http://localhost:3000`).

Using a local server avoids subtle issues if the browser restricts `file://` behavior.

## Project layout

| File        | Role                                      |
| ----------- | ----------------------------------------- |
| `index.html` | Markup and structure                   |
| `styles.css` | Layout and visuals                     |
| `app.js`     | Grid logic, drag-and-drop, surge logic |

## Configuration

In `app.js`, the constant **`GRID_SIZE`** (default `9`) sets the board width and height. Related layout uses the same value via CSS variables where applicable.

## Assets and licenses

Some inline SVG icons are derived from **Font Awesome Free 6** (see comments in `app.js`). See [Font Awesome Free license](https://fontawesome.com/license/free) for terms.
