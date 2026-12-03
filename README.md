# DubFinder

An indoor "street view" wayfinder for UW campus buildings, starting with a section of the first floor of Mary Gates Hall.

## Overview

Google Maps shows what buildings look like from the outside, but not the inside. Students, especially freshmen, often struggle to find the right classroom. DubFinder is a web prototype that lets users explore a building's hallways through photos, moving between scenes by clicking directional arrows, or picking a room number from a side menu to be guided there right away.

## Scope

This prototype covers the main entrance to [FILL IN: wing/hallway] of Mary Gates Hall. Every scene is a real photo. Extending the map to the rest of the building only requires adding photos and entries to `data/scenes.json`, with no code changes.

## Features

- Photo-based hallway viewer, similar to Google Street View
- Directional arrows to move between connected photos, with a Street View style transition
- Minimap showing where you are and which way you are facing (floor plan: [UW Undergraduate Academic Affairs](https://www.washington.edu/uaa/img/mgh/first.jpg), 2007, so some room numbers have changed)
- Side menu of rooms with search, and the current room highlighted
- Click a room and the app finds the shortest route (BFS) and walks you there scene by scene

## Tech Stack

- JavaScript (ES modules), HTML, CSS
- No frameworks or build step
- LLM-assisted coding for building the prototype

## Project Structure

```
DubFinder-repo/
├── data/scenes.json     # the map: scenes, links between them, rooms, minimap positions
├── data/mgh-floor1.png  # UW floor 1 plan for the minimap
├── photos/              # compressed hallway photos
├── src/
│   ├── index.html
│   ├── main.js          # startup and "go to room" logic
│   ├── menu.js / .css   # room list, search, highlight
│   ├── viewer.js / .css # photo display
│   ├── arrows.js / .css # directional arrows
│   ├── transition.js    # movement animation between photos
│   ├── minimap.js / .css # floor map with current position
│   ├── pathfinding.js   # BFS route finder
│   └── style.css
└── docs/                # slides and presentation assets
```

## Getting Started

```bash
git clone https://github.com/YOUR-USERNAME/DubFinder.git
cd DubFinder-repo
python3 -m http.server
```

Then open http://localhost:8000/src/ in your browser. (Python is used here only as a simple local web server. The project itself is JavaScript.)

## Team

| Member | Role |
|---|---|
| Andy Nguyen | Timekeeper / Submissions / Presentation |
| Aryan Rodrigues | Developer / Prototype builder |
| Kai Wang | Developer / Prototype builder |
| Hyundam (Ryan) Choi | Developer / Prototype builder |
| Peter Yin | Photos / Data collection |
| Laksh Patel | Presentation / Pitch |

## Contributing

1. Create a branch: `git checkout -b feature/your-feature-name`
2. Commit your changes and push the branch
3. Open a pull request and have a teammate review it before merging
