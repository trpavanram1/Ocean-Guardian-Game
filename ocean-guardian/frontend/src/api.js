// Client for the Java score server.
// If the server is not reachable (or VITE_API_BASE is set to "offline"),
// everything falls back to the browser's localStorage, so the game always works.
const BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:8080';
const OFFLINE = !BASE || BASE === 'offline';
const LS_HIGH = 'ocean-guardian-highscore';
const LS_BOARD = 'ocean-guardian-leaderboard';

const ls = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ } },
};

async function request(path, options) {
  if (OFFLINE) throw new Error('offline');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 2500);
  try {
    const res = await fetch(BASE + path, { ...options, signal: ctrl.signal });
    if (!res.ok) throw new Error(res.status);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/** Returns { highScore, leaderboard, online } */
export async function loadScores() {
  try {
    const [hs, board] = await Promise.all([request('/api/highscore'), request('/api/leaderboard')]);
    return { highScore: hs.high_score ?? 0, leaderboard: board, online: true };
  } catch {
    return { highScore: ls.get(LS_HIGH, { high_score: 0 }).high_score, leaderboard: ls.get(LS_BOARD, []), online: false };
  }
}

/** Saves a finished run. Returns { highScore, leaderboard, online } */
export async function submitScore(name, score, character) {
  try {
    await request('/api/scores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, score, character }),
    });
    return await loadScores();
  } catch {
    const high = Math.max(ls.get(LS_HIGH, { high_score: 0 }).high_score, score);
    ls.set(LS_HIGH, { high_score: high });
    const board = [...ls.get(LS_BOARD, []), { name, score, character }]
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
    ls.set(LS_BOARD, board);
    return { highScore: high, leaderboard: board, online: false };
  }
}
