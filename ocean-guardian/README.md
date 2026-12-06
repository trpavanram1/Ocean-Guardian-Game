# Ocean Guardian
**Marine Plastic Pollution Awareness Game · SDG 14: Life Below Water · Team CodeForge**

A web version of the Ocean Guardian Pygame game. The player picks a marine guardian, moves along
the sea floor, catches falling healthy food and dodges falling plastic pollution. Three pollution
hits end the mission. A results page ("Mission Analysis") summarises the run and shows an ocean fact.

## Tech stack
| Layer | Technology | Files |
|---|---|---|
| Structure | HTML5 + `<canvas>` | `frontend/index.html` |
| Styling | CSS3 | `frontend/src/App.css` |
| Game logic | JavaScript | `frontend/src/game/*.js` |
| User interface | React 18 (Vite) | `frontend/src/App.jsx`, `frontend/src/components/*` |
| Backend | Java 17+ (JDK only) | `backend/src/com/oceanguardian/ScoreServer.java` |

## Game flow (same as the Pygame version)
Loading → Nickname → Character select → Countdown (3-2-1) → Playing → Game Over → Mission Analysis → Retry dialog / Menu

## Gameplay rules
- **Characters:** Sea Turtle (Balanced), Shark (Fast), Reef Shark (Bold), Clownfish (Agile), Diver (Steady). Each has its own speed and size.
- **Food:** Fish +10, Shrimp +15, Kelp +8, Starfish +25.
- **Pollution:** Bottle, Bag, Can, Six-pack rings. Three hits end the mission.
- **Difficulty:** level goes up every 8 seconds. Items fall faster, spawn more often, and the pollution share rises from 42% (capped at 82%).
- **Facing:** the guardian faces up by default and turns left or right only while that key is held.
- **High score:** stored in `backend/data/highscore.json` in the same format as the Pygame file (`{"high_score": 907}`).

## Controls
| Screen | Keys |
|---|---|
| Character select | ← / → or A / D to select · Enter / Space to start |
| In game | ← / → or A / D to move (on-screen buttons on touch devices) |
| Results | Enter / Space / R opens the retry dialog · M / Esc goes to the menu |
| Retry dialog | Enter / Space / Y means Yes · N / Esc means No |

## How to run
### 1. Backend (Java), port 8080
```bash
cd backend
javac -d out src/com/oceanguardian/ScoreServer.java
java -cp out com.oceanguardian.ScoreServer
```
### 2. Frontend (React), port 5173
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173.

If the Java server is not running, the game still works. The high score and leaderboard are then saved in the browser (localStorage), and the leaderboard shows a "Local" tag instead of "Server".

## REST API
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/highscore` | `{"high_score": 907}` |
| GET | `/api/leaderboard` | Top 10 runs `[{name, score, character}]` |
| POST | `/api/scores` | Body `{"name":"Pallavi","score":420,"character":"turtle"}` |
| GET | `/api/health` | Health check |

## Project structure
```
ocean-guardian/
├── README.md
├── backend/
│   ├── data/highscore.json
│   └── src/com/oceanguardian/ScoreServer.java
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx               screens, HUD, results, retry dialog
        ├── App.css
        ├── api.js                Java API client with localStorage fallback
        ├── components/
        │   ├── OceanCanvas.jsx   game loop + background
        │   └── Sprite.jsx        small animated previews
        └── game/
            ├── config.js         characters, food, trash, facts
            ├── engine.js         spawning, movement, collisions, levels
            ├── draw.js           canvas artwork (ported from Pygame)
            └── sound.js          synthesised sound effects (Web Audio)
```

## Production build
```bash
cd frontend
npm run build      # output: frontend/dist
```
