"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const COLS = 20;
const ROWS = 20;
const CELL = 26;
const W = COLS * CELL;
const H = ROWS * CELL;
const BEST_KEY = "snake-…core";

type Dir = "up" | "down" | "left" | "right";
type Point = { x: number; y: number };
type Status = "ready" | "playing" | "paused" | "over";

const DIRS: Record<Dir, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const OPPOSITE: Record<Dir, Dir> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

function spawnFood(snake: Point[]): Point | null {
  const taken = new Set(snake.map((c) => `${c.x},${c.y}`));
  const free: Point[] = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (!taken.has(`${x},${y}`)) free.push({ x, y });
    }
  }
  if (free.length === 0) return null;
  return free[Math.floor(Math.random() * free.length)];
}

function initialState() {
  const cx = Math.floor(COLS / 2);
  const cy = Math.floor(ROWS / 2);
  const snake: Point[] = [
    { x: cx, y: cy },
    { x: cx - 1, y: cy },
    { x: cx - 2, y: cy },
  ];
  return {
    snake,
    dir: "right" as Dir,
    pending: [] as Dir[],
    food: spawnFood(snake) as Point,
  };
}

function speedFor(score: number) {
  return Math.max(60, 160 - score * 4);
}

function rr(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export default function SnakeGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameRef = useRef(initialState());
  const scoreRef = useRef(0);
  const bestRef = useRef(0);
  const statusRef = useRef<Status>("ready");
  const wonRef = useRef(false);

  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [status, setStatus] = useState<Status>("ready");
  const [won, setWon] = useState(false);

  const setGameState = (s: Status) => {
    statusRef.current = s;
    setStatus(s);
  };

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const g = gameRef.current;

    // background
    ctx.fillStyle = "#0b1220";
    ctx.fillRect(0, 0, W, H);

    // subtle grid
    ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
    ctx.lineWidth = 1;
    for (let i = 1; i < COLS; i++) {
      ctx.beginPath();
      ctx.moveTo(i * CELL + 0.5, 0);
      ctx.lineTo(i * CELL + 0.5, H);
      ctx.stroke();
    }
    for (let j = 1; j < ROWS; j++) {
      ctx.beginPath();
      ctx.moveTo(0, j * CELL + 0.5);
      ctx.lineTo(W, j * CELL + 0.5);
      ctx.stroke();
    }

    // food (apple)
    if (g.food && g.food.x >= 0) {
      const cx = g.food.x * CELL + CELL / 2;
      const cy = g.food.y * CELL + CELL / 2;
      const rad = CELL * 0.34;
      const grad = ctx.createRadialGradient(
        cx - rad * 0.35,
        cy - rad * 0.35,
        rad * 0.2,
        cx,
        cy,
        rad
      );
      grad.addColorStop(0, "#fb7185");
      grad.addColorStop(1, "#e11d48");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#84cc16";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - rad);
      ctx.lineTo(cx + 3, cy - rad - 5);
      ctx.stroke();
    }

    // snake (tail first, head last so the head is on top)
    const n = g.snake.length;
    for (let i = n - 1; i >= 0; i--) {
      const s = g.snake[i];
      const x = s.x * CELL;
      const y = s.y * CELL;
      if (i === 0) {
        ctx.fillStyle = "#34d399";
      } else {
        const t = i / Math.max(1, n - 1);
        const green = Math.round(190 - t * 110);
        ctx.fillStyle = `rgb(16, ${green}, 96)`;
      }
      rr(ctx, x + 1.5, y + 1.5, CELL - 3, CELL - 3, 6);
      ctx.fill();
    }

    // eyes on the head, oriented by direction
    const head = g.snake[0];
    if (head) {
      const d = DIRS[g.dir];
      const hx = head.x * CELL + CELL / 2;
      const hy = head.y * CELL + CELL / 2;
      const off = CELL * 0.18;
      const px = d.y !== 0 ? off : 0;
      const py = d.x !== 0 ? off : 0;
      const fx = d.x * CELL * 0.16;
      const fy = d.y * CELL * 0.16;
      ctx.fillStyle = "#052e16";
      ctx.beginPath();
      ctx.arc(hx + fx + px, hy + fy + py, CELL * 0.07, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(hx + fx - px, hy + fy - py, CELL * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
  }, []);

  // load best score from the browser
  useEffect(() => {
    try {
      const v = window.localStorage.getItem(BEST_KEY);
      if (v) {
        const num = parseInt(v, 10);
        if (!Number.isNaN(num)) {
          bestRef.current = num;
          setBest(num);
        }
      }
    } catch {
      /* storage unavailable */
    }
    draw();
  }, [draw]);

  const endGame = useCallback(
    (didWin: boolean) => {
      wonRef.current = didWin;
      setWon(didWin);
      const s = scoreRef.current;
      if (s > bestRef.current) {
        bestRef.current = s;
        setBest(s);
        try {
          window.localStorage.setItem(BEST_KEY, String(s));
        } catch {
          /* storage unavailable */
        }
      }
      setGameState("over");
      draw();
    },
    [draw]
  );

  const start = useCallback(() => {
    gameRef.current = initialState();
    scoreRef.current = 0;
    setScore(0);
    wonRef.current = false;
    setWon(false);
    setGameState("playing");
    draw();
  }, [draw]);

  const togglePause = useCallback(() => {
    if (statusRef.current === "playing") setGameState("paused");
    else if (statusRef.current === "paused") setGameState("playing");
  }, []);

  const queueDir = useCallback((dir: Dir) => {
    const g = gameRef.current;
    const last = g.pending.length ? g.pending[g.pending.length - 1] : g.dir;
    if (dir === OPPOSITE[last] || dir === last) return;
    if (g.pending.length < 3) g.pending.push(dir);
  }, []);

  const onDir = useCallback(
    (dir: Dir) => {
      if (statusRef.current === "ready") start();
      if (statusRef.current === "playing") queueDir(dir);
    },
    [start, queueDir]
  );

  // keyboard controls
  useEffect(() => {
    const map: Record<string, Dir> = {
      ArrowUp: "up",
      ArrowDown: "down",
      ArrowLeft: "left",
      ArrowRight: "right",
      w: "up",
      W: "up",
      s: "down",
      S: "down",
      a: "left",
      A: "left",
      d: "right",
      D: "right",
    };
    const onKey = (e: KeyboardEvent) => {
      const k = e.key;
      if (map[k]) {
        e.preventDefault();
        onDir(map[k]);
        return;
      }
      if (k === " " || k === "p" || k === "P") {
        e.preventDefault();
        togglePause();
        return;
      }
      if (k === "Enter" || k === "r" || k === "R") {
        e.preventDefault();
        if (statusRef.current === "ready" || statusRef.current === "over") {
          start();
        }
        return;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onDir, togglePause, start]);

  // game loop (self-scheduling so speed can change with score)
  useEffect(() => {
    if (status !== "playing") return;
    let timer: number;

    const step = () => {
      const g = gameRef.current;
      if (g.pending.length) {
        const next = g.pending.shift() as Dir;
        if (next !== OPPOSITE[g.dir]) g.dir = next;
      }
      const d = DIRS[g.dir];
      const head = g.snake[0];
      const nx = head.x + d.x;
      const ny = head.y + d.y;

      // wall collision
      if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) {
        endGame(false);
        return;
      }

      const eats = g.food.x === nx && g.food.y === ny;
      // when not eating, the tail cell is vacated this tick, so exclude it
      const body = eats ? g.snake : g.snake.slice(0, -1);
      if (body.some((c) => c.x === nx && c.y === ny)) {
        endGame(false);
        return;
      }

      const newSnake: Point[] = [{ x: nx, y: ny }, ...g.snake];
      if (eats) {
        scoreRef.current += 1;
        setScore(scoreRef.current);
        g.snake = newSnake;
        const nf = spawnFood(g.snake);
        if (!nf) {
          endGame(true);
          return;
        }
        g.food = nf;
      } else {
        g.snake = newSnake.slice(0, -1);
      }

      draw();
      if (statusRef.current === "playing") {
        timer = window.setTimeout(step, speedFor(scoreRef.current));
      }
    };

    timer = window.setTimeout(step, speedFor(scoreRef.current));
    return () => window.clearTimeout(timer);
  }, [status, endGame, draw]);

  const speedLevel = 1 + Math.floor(score / 5);

  const overlay =
    status === "ready" ? (
      <div className="overlay">
        <h2>Ready</h2>
        <p>Press Enter or tap Start</p>
        <button type="button" className="btn primary" onClick={start}>
          Start
        </button>
      </div>
    ) : status === "paused" ? (
      <div className="overlay">
        <h2>Paused</h2>
        <button type="button" className="btn primary" onClick={togglePause}>
          Resume
        </button>
      </div>
    ) : status === "over" ? (
      <div className="overlay">
        <h2>{won ? "You win!" : "Game over"}</h2>
        <p>Score: {score}</p>
        <button type="button" className="btn primary" onClick={start}>
          New game
        </button>
      </div>
    ) : null;

  return (
    <main className="wrap">
      <header className="hud">
        <h1>Snake</h1>
        <div className="stats">
          <div className="stat">
            <span className="label">Score</span>
            <span className="value">{score}</span>
          </div>
          <div className="stat">
            <span className="label">Best</span>
            <span className="value">{best}</span>
          </div>
          <div className="stat">
            <span className="label">Speed</span>
            <span className="value">{speedLevel}</span>
          </div>
        </div>
      </header>

      <div className="board-wrap">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="board"
          aria-label="Snake board"
        />
        {overlay}
      </div>

      <div className="controls">
        <div className="btn-row">
          <button type="button" className="btn" onClick={togglePause}>
            {status === "playing" ? "Pause" : "Resume"}
          </button>
          <button type="button" className="btn" onClick={start}>
            Restart
          </button>
        </div>
        <div className="dpad" aria-label="Direction controls">
          <button type="button" className="dbtn up" onClick={() => onDir("up")} aria-label="Up">
            ▲
          </button>
          <button type="button" className="dbtn left" onClick={() => onDir("left")} aria-label="Left">
            ◀
          </button>
          <button type="button" className="dbtn right" onClick={() => onDir("right")} aria-label="Right">
            ▶
          </button>
          <button type="button" className="dbtn down" onClick={() => onDir("down")} aria-label="Down">
            ▼
          </button>
        </div>
      </div>

      <p className="hint">
        Arrows / WASD to move · Space to pause · Enter to start or restart
      </p>
    </main>
  );
}
