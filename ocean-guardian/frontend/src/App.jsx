import { useCallback, useEffect, useRef, useState } from 'react';
import OceanCanvas from './components/OceanCanvas.jsx';
import Sprite from './components/Sprite.jsx';
import { CHARACTERS, CHAR_ORDER, FOOD_TYPES, TRASH_TYPES, FACTS, MAX_HITS, SECONDS_PER_LEVEL, levelOf } from './game/config.js';
import { createRun } from './game/engine.js';
import { sfx, setSoundEnabled } from './game/sound.js';
import { loadScores, submitScore } from './api.js';

const SCREENS = { LOADING: 'loading', NICKNAME: 'nickname', SELECT: 'select', COUNTDOWN: 'countdown', PLAYING: 'playing', GAMEOVER: 'gameover', RESULTS: 'results' };

function Leaderboard({ entries, online }) {
  return (
    <section className="side-card">
      <div className="side-head">
        <h3>Leaderboard</h3>
        <span className="status">{online ? 'Synced with server' : 'Saved on this device'}</span>
      </div>
      {entries.length === 0 ? (
        <p className="muted">No missions recorded yet.</p>
      ) : (
        <table className="board">
          <tbody>
            {entries.slice(0, 8).map((e, i) => (
              <tr key={i}>
                <td className="rank">{i + 1}</td>
                <td>{e.name}<span className="sub">{CHARACTERS[e.character]?.name ?? ''}</span></td>
                <td className="num">{e.score}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function Briefing() {
  return (
    <section className="side-card">
      <h3>How to play</h3>
      <p className="muted">
        Pollution is falling into the reef. Move along the sea floor, collect healthy food and avoid plastic waste.
        Three pollution hits end the mission.
      </p>
      <h4>Collect</h4>
      <ul className="legend">
        {FOOD_TYPES.map((f) => (
          <li key={f.name}><Sprite draw={f.draw} size={30} box={40} label={f.name} /><span>{f.name}</span><b>+{f.points}</b></li>
        ))}
      </ul>
      <h4>Avoid</h4>
      <ul className="legend">
        {TRASH_TYPES.map((f) => (
          <li key={f.name}><Sprite draw={f.draw} size={30} box={40} label={f.name} /><span>{f.name}</span><b className="bad">Hit</b></li>
        ))}
      </ul>
      <p className="muted small">Difficulty rises every {SECONDS_PER_LEVEL} seconds: items fall faster and pollution becomes more common.</p>
    </section>
  );
}

export default function App() {
  const [screen, setScreen] = useState(SCREENS.LOADING);
  const [nickname, setNickname] = useState('');
  const [selected, setSelected] = useState(0);
  const [hud, setHud] = useState({ score: 0, hits: 0, level: 1, progress: 0 });
  const [count, setCount] = useState(3);
  const [result, setResult] = useState(null);
  const [retryOpen, setRetryOpen] = useState(false);
  const [sound, setSound] = useState(true);
  const [scores, setScores] = useState({ highScore: 0, leaderboard: [], online: false });

  const runRef = useRef(null);
  const screenRef = useRef(screen);
  const keysRef = useRef({ left: false, right: false });
  const highRef = useRef(0);
  const hudKey = useRef('');
  screenRef.current = screen;
  highRef.current = scores.highScore;

  useEffect(() => { loadScores().then(setScores); }, []);
  useEffect(() => { setSoundEnabled(sound); }, [sound]);

  // Loading screen: 2 seconds, like the Pygame version.
  useEffect(() => {
    if (screen !== SCREENS.LOADING) return;
    const id = setTimeout(() => setScreen(SCREENS.NICKNAME), 2000);
    return () => clearTimeout(id);
  }, [screen]);

  // Countdown 3-2-1, 0.75 s per number.
  useEffect(() => {
    if (screen !== SCREENS.COUNTDOWN) return;
    if (count <= 0) { setScreen(SCREENS.PLAYING); return; }
    const id = setTimeout(() => setCount((c) => c - 1), 750);
    return () => clearTimeout(id);
  }, [screen, count]);

  // Game-over flash for 2 seconds, then the results page.
  useEffect(() => {
    if (screen !== SCREENS.GAMEOVER) return;
    const id = setTimeout(() => setScreen(SCREENS.RESULTS), 2000);
    return () => clearTimeout(id);
  }, [screen]);

  const beginCountdown = useCallback(() => {
    runRef.current = createRun(CHAR_ORDER[selected]);
    keysRef.current = { left: false, right: false };
    setHud({ score: 0, hits: 0, level: 1, progress: 0 });
    setRetryOpen(false);
    setCount(3);
    setScreen(SCREENS.COUNTDOWN);
    sfx.start();
  }, [selected]);

  const events = {
    onFood: () => sfx.food(),
    onHit: () => { sfx.trash(); sfx.hurt(); },
    onTick: (run) => {
      const level = levelOf(run.difficultyT);
      const progress = Math.round(((run.difficultyT % SECONDS_PER_LEVEL) / SECONDS_PER_LEVEL) * 50) / 50;
      const key = `${run.score}|${run.obstaclesHit}|${level}|${progress}`;
      if (key !== hudKey.current) {
        hudKey.current = key;
        setHud({ score: run.score, hits: run.obstaclesHit, level, progress });
      }
    },
    onEnd: (run) => {
      const newHigh = run.score > highRef.current;
      newHigh ? sfx.highscore() : sfx.gameover();
      setHud((h) => ({ ...h, hits: run.obstaclesHit }));
      setResult({
        score: run.score,
        healthy: run.healthyCaught,
        hits: run.obstaclesHit,
        time: run.difficultyT,
        level: levelOf(run.difficultyT),
        character: run.key,
        newHigh,
        best: Math.max(run.score, highRef.current),
        fact: FACTS[Math.floor(Math.random() * FACTS.length)],
      });
      setScreen(SCREENS.GAMEOVER);
      submitScore(nickname.trim(), run.score, run.key).then(setScores);
    },
  };

  // Keyboard controls (mirrors the Pygame control scheme).
  useEffect(() => {
    const isLeft = (k) => k === 'ArrowLeft' || k === 'a' || k === 'A';
    const isRight = (k) => k === 'ArrowRight' || k === 'd' || k === 'D';
    const down = (e) => {
      const k = e.key;
      if (screen === SCREENS.PLAYING) {
        if (isLeft(k)) { keysRef.current.left = true; e.preventDefault(); }
        if (isRight(k)) { keysRef.current.right = true; e.preventDefault(); }
      } else if (screen === SCREENS.SELECT) {
        if (isLeft(k)) setSelected((s) => (s - 1 + CHAR_ORDER.length) % CHAR_ORDER.length);
        else if (isRight(k)) setSelected((s) => (s + 1) % CHAR_ORDER.length);
        else if (k === 'Enter' || k === ' ') { e.preventDefault(); beginCountdown(); }
      } else if (screen === SCREENS.RESULTS) {
        if (retryOpen) {
          if (k === 'y' || k === 'Y' || k === 'Enter' || k === ' ') { e.preventDefault(); beginCountdown(); }
          else if (k === 'n' || k === 'N' || k === 'Escape') setRetryOpen(false);
        } else if (k === 'r' || k === 'R' || k === 'Enter' || k === ' ') { e.preventDefault(); setRetryOpen(true); }
        else if (k === 'm' || k === 'M' || k === 'Escape') setScreen(SCREENS.SELECT);
      }
    };
    const up = (e) => {
      if (isLeft(e.key)) keysRef.current.left = false;
      if (isRight(e.key)) keysRef.current.right = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [screen, retryOpen, beginCountdown]);

  const hold = (dir, value) => (e) => { e.preventDefault(); keysRef.current[dir] = value; };
  const submitNickname = (e) => { e.preventDefault(); if (nickname.trim()) setScreen(SCREENS.SELECT); };
  const current = CHARACTERS[CHAR_ORDER[selected]];
  const frozen = screen === SCREENS.GAMEOVER || screen === SCREENS.RESULTS;

  const menuScreen = screen === SCREENS.NICKNAME || screen === SCREENS.SELECT || screen === SCREENS.RESULTS;

  return (
    <div className={`app screen-${screen}`}>
      <OceanCanvas runRef={runRef} screenRef={screenRef} keysRef={keysRef} events={events} />
      <div className={`shade ${frozen ? 'blurred' : ''}`} />

      <header className="topbar">
        <div className="brand">
          <h1>Ocean Guardian</h1>
          <p>Marine plastic pollution awareness · SDG 14, Life Below Water · Team CodeForge</p>
        </div>
        <button className="ghost" onClick={() => setSound((s) => !s)} aria-pressed={sound}>
          Sound {sound ? 'on' : 'off'}
        </button>
      </header>

      {menuScreen && (
        <>
          <aside className="side left"><Briefing /></aside>
          <aside className="side right">
            <Leaderboard entries={scores.leaderboard} online={scores.online} />
            <section className="side-card">
              <h3>Controls</h3>
              <table className="keys">
                <tbody>
                  <tr><td><kbd>←</kbd> <kbd>→</kbd> / <kbd>A</kbd> <kbd>D</kbd></td><td>Move</td></tr>
                  <tr><td><kbd>Enter</kbd></td><td>Start / confirm</td></tr>
                  <tr><td><kbd>R</kbd></td><td>Retry dialog</td></tr>
                  <tr><td><kbd>M</kbd> / <kbd>Esc</kbd></td><td>Menu</td></tr>
                </tbody>
              </table>
            </section>
          </aside>
        </>
      )}

      {screen === SCREENS.PLAYING && (
        <>
          <div className="hud">
            <div className="hud-box"><b>{hud.score}</b><span>Score</span></div>
            <div className="hud-mid">
              <span>Level {hud.level}</span>
              <div className="meter"><i style={{ width: `${hud.progress * 100}%` }} /></div>
            </div>
            <div className="hud-box right"><b className="danger">{hud.hits} / {MAX_HITS}</b><span>Pollution hits</span></div>
          </div>
          <div className="touch">
            <button onPointerDown={hold('left', true)} onPointerUp={hold('left', false)} onPointerLeave={hold('left', false)} aria-label="Move left">◀</button>
            <button onPointerDown={hold('right', true)} onPointerUp={hold('right', false)} onPointerLeave={hold('right', false)} aria-label="Move right">▶</button>
          </div>
        </>
      )}

      <div className="col">
          {screen === SCREENS.LOADING && (
            <div className="overlay center tint">
                            <h2 className="display">Ocean Guardian</h2>
              <p className="accent">by Team CodeForge</p>
              <p className="muted">Life Below Water</p>
              <div className="loadbar"><span /></div>
            </div>
          )}

          {screen === SCREENS.NICKNAME && (
            <form className="overlay center" onSubmit={submitNickname}>
                            <h2>Enter your nickname</h2>
              <p className="muted">Your nickname appears on the results page and leaderboard.</p>
              <input
                className="field"
                autoFocus
                maxLength={18}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Nickname"
                aria-label="Nickname"
              />
              <div className="row">
                <button type="button" className="btn secondary" onClick={() => setNickname('')}>Clear</button>
                <button type="submit" className="btn primary" disabled={!nickname.trim()}>Continue</button>
              </div>
            </form>
          )}

          {screen === SCREENS.SELECT && (
            <div className="overlay">
              <p className="greeting">Welcome, {nickname}</p>
              <h2 className="title">Choose your marine guardian</h2>
              <p className="muted center-text">Select a guardian, then protect the ocean from pollution.</p>
              <div className="cards" role="listbox" aria-label="Characters">
                {CHAR_ORDER.map((key, i) => (
                  <button
                    key={key}
                    role="option"
                    aria-selected={i === selected}
                    className={`card ${i === selected ? 'active' : ''}`}
                    onClick={() => (i === selected ? beginCountdown() : setSelected(i))}
                  >
                    <Sprite draw={CHARACTERS[key].draw} size={42} box={76} label={CHARACTERS[key].name} />
                    <span className="card-name">{CHARACTERS[key].name}</span>
                    <span className="card-trait">{CHARACTERS[key].trait}</span>
                  </button>
                ))}
              </div>
              <dl className="specs">
                <div><dt>Selected</dt><dd>{current.name}</dd></div>
                <div><dt>Speed</dt><dd>{current.speed.toFixed(2)}</dd></div>
                <div><dt>Size</dt><dd>{current.size}</dd></div>
              </dl>
              <button className="btn primary wide" onClick={beginCountdown}>Start mission</button>
              <p className="best">Personal best <b>{scores.highScore}</b></p>
              <p className="hint">Click a guardian, or use ← → and Enter</p>
            </div>
          )}

          {screen === SCREENS.COUNTDOWN && (
            <div className="overlay center">
              <div className="count" key={count}>{Math.max(count, 1)}</div>
              <p className="muted">Get ready</p>
            </div>
          )}

          {screen === SCREENS.GAMEOVER && (
            <div className="overlay center dim">
              <h2 className="display danger">Game Over</h2>
              <p className="muted">You hit {MAX_HITS} pollution obstacles.</p>
            </div>
          )}

          {screen === SCREENS.RESULTS && result && (
            <div className="overlay results">
              <div className="panel header-panel">
                <h2>Mission report</h2>
                <p>{nickname} · {CHARACTERS[result.character].name}</p>
              </div>
              <div className="panel best-panel">
                <div>
                  <span className="label">Personal best</span>
                  {result.newHigh && <span className="badge">New record</span>}
                </div>
                <b>{result.best}</b>
              </div>
              <div className="panel table-panel">
                <div className="table-head">This run</div>
                <table className="results-table">
                  <tbody>
                    <tr><th>Impact score</th><td>{result.score}</td></tr>
                    <tr><th>Healthy items caught</th><td>{result.healthy}</td></tr>
                    <tr><th>Pollution obstacles hit</th><td>{result.hits}</td></tr>
                    <tr><th>Survival time</th><td>{result.time.toFixed(1)} s</td></tr>
                    <tr><th>Difficulty reached</th><td>Level {result.level}</td></tr>
                  </tbody>
                </table>
              </div>
              <div className="panel fact-panel">
                <span className="label">Did you know?</span>
                <p>{result.fact}</p>
              </div>
              <div className="row">
                <button className="btn primary" onClick={() => setRetryOpen(true)}>Try again</button>
                <button className="btn secondary" onClick={() => setScreen(SCREENS.SELECT)}>Menu</button>
              </div>
              <p className="hint">Enter / Space / Y · Try again &nbsp;&nbsp; M / Esc · Menu</p>

              {retryOpen && (
                <div className="dialog-backdrop" role="dialog" aria-modal="true" aria-labelledby="retry-title">
                  <div className="dialog">
                    <h3 id="retry-title">Try again?</h3>
                    <p className="muted">Your current result will remain available if you choose No.</p>
                    <div className="row">
                      <button className="btn primary" autoFocus onClick={beginCountdown}>Yes</button>
                      <button className="btn danger-btn" onClick={() => setRetryOpen(false)}>No</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
      </div>
    </div>
  );
}
