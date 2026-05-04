# BuildLog — Design System

## Aesthetic
Pure dark terminal. Monospace everywhere. Matrix-hacker aesthetic.

## Typography
- Primary font: `'JetBrains Mono', 'Fira Code', 'Courier New', monospace`
- All text monospace — no exceptions
- Sizes: xs=10px, sm=11px, base=13px, lg=16px, xl=20px, 2xl=28px
- Line height: 1.5 for body, 1.2 for headings

## Color System (CSS Variables)
All theming via `data-theme` on `<html>`:
- `--bg`: page background
- `--surface`: card/panel background  
- `--border`: border color
- `--text`: primary text
- `--muted`: dimmed text (50% opacity of --text)
- `--accent`: theme accent color

### Themes
- `default`: bg=#000, text=#ffffff, accent=#ffffff
- `amber`: bg=#0a0800, text=#ffc947, accent=#ffc947
- `matrix`: bg=#001a00, text=#00ff41, accent=#00ff41
- `blue`: bg=#00080f, text=#00b4ff, accent=#00b4ff
- `pink`: bg=#0f0008, text=#ff69b4, accent=#ff69b4

## Layout
- Full viewport dark background
- Max content width: 860px, centered
- Padding: 16px horizontal on mobile, 24px on desktop
- All borders: 1px solid var(--border)

## Components
- Cards: bg=var(--surface), border, no border-radius (sharp corners for terminal feel)
- Buttons: border, monospace, no radius, hover = bg flip
- Inputs: dark bg, border, monospace
- Tabs: plain text, active = accent color + bottom border

## Animations
- Cursor blink: CSS @keyframes
- Gold card glow: pulsing box-shadow
- Card 3D tilt: CSS transform on mousemove
- Heatmap: fade-in on load
