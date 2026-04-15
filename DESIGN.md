# Sokoban — Classic Puzzle Game

## Tone & Aesthetic
Minimalist, retro-inspired puzzle game aesthetic. Dark neutral monochromatic theme evokes classic Game Boy-era Sokoban. All visual weight comes from game tiles and move counter—zero decoration.

## Color Palette

| Role | OKLCH | Usage |
|------|-------|-------|
| Primary Accent | `0.72 0.19 43` (golden-brown) | Goal tiles, active UI highlights |
| Game Wall | `0.25 0.02 0` (dark stone) | Impassable boundaries |
| Game Floor | `0.55 0.04 40` (tan-brown) | Walkable paths |
| Game Box | `0.35 0.06 30` (brown) | Pushable boxes |
| Player | `0.58 0.22 25` (rust-red) | Player character |
| Background | `0.15 0 0` (near-black) | Page background |
| Foreground | `0.92 0 0` (off-white) | Text, UI elements |

## Typography
- Display: "General Sans" (geometric, clean)
- Body: "General Sans" (matching display for unity)
- Mono: "JetBrains Mono" (move counter, technical readability)

## Structural Zones

| Zone | Treatment | Role |
|------|-----------|------|
| Header | `bg-card` + `border-b` border | Move counter, title |
| Game Board | `bg-background` centered | Canvas-rendered game grid |
| Controls | `bg-card` + minimal styling | Instructions, restart button |

## Shape Language
Minimal border radius (0.25rem). Game tiles are perfect squares with 1px borders for grid definition. No shadows—flat aesthetic. Buttons use square corners with clear hover states.

## Component Patterns
- Score display: mono font, high contrast text on dark bg
- Buttons: primary golden accent on hover/active, clear focus indicators
- Grid: cell-based layout using canvas rendering for performance

## Motion & Interaction
No entrance animations. Smooth state transitions on moves (0.3s cubic-bezier). Grid updates respond immediately to input. Win screen fades in. Restart resets board to initial state.

## Constraints
High contrast maintained across all game elements. Move counter always visible. Grid cells must be clearly distinguishable. No animations during gameplay to preserve clarity.

## Game-Specific Details
Ten-level grid rendered via canvas. Custom game logic handles collisions, box stacking rules, and win conditions. Keyboard input (WASD + arrow keys) with debouncing to prevent duplicate moves.
