# AI Snake

A finished Next.js snake game generated from **one prompt** by a local
`Qwen4-35B-A3B-Q4_K_M` model running on a two-GPU desktop PC.

**Live demo:** [llama-snake.vercel.app](https://llama-snake.vercel.app)

![Snake screenshot](assets/screenshot.png)

Built on 2026-12-12 with the Hermes Agent CLI talking to a local `llama-server`
router across an **RTX 3080 (10 GiB) + GTX 1080 (8 GiB)**. No cloud model, no
game-engine dependency.

## What was generated

The entire app came from [`prompts/snake.md`](prompts/snake.md) — a single task
prompt specifying the stack, gameplay rules, controls and folder layout.

| Piece | Detail |
|---|---|
| Stack | Next.js 14 (App Router), TypeScript, React 18 |
| Game loop | Hand-written `requestAnimationFrame` loop in `app/page.tsx` |
| Rendering | HTML canvas, 20×20 grid, no game engine |
| Features | Growth, wall + self collision, eat food, rising speed, score, best score in `localStorage`, pause/restart, keyboard + on-screen D-pad |
| Size | ~440 lines of game code in `app/page.tsx` |

## Run it

Requires Node.js 18.17+.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

Production check:

```bash
npm run typecheck
npm run build
npm start
```

## Controls

- **Arrow keys / WASD** — move (reversing into your own neck is ignored)
- **Space / P** — pause or resume
- **Enter / R** — start or restart
- On-screen D-pad and buttons for mouse/touch play

## Same prompt, different local models

The prompt in `prompts/snake.md` was run as a model comparison on the same
machine and same serving stack. Four local presets were on the box, including
one community fine-tune.

| Model | Preset context | Result |
|---|---:|---|
| `Gemma4-26B` | 64K | tested |
| `Qwen3.6-35B-A3B-UD-Q4_K_M` | 64K | tested |
| `Qwen4-35B-A3B-Q4_K_M` | 64K | **best result — shipped in this repo** |
| community Qwen3.6 fine-tune | 64K | tested |

`Qwen4-35B-A3B-Q4_K_M` produced the most complete, playable result against the
prompt, so its run is the one published here. Only the winner's full output tree
is included; the other runs were evaluated locally on the same task.

## Hardware and local inference stack

| Component | Configuration |
|---|---|
| GPU 0 | NVIDIA RTX 3080, 10 GiB, compute 8.6 (`sm_86`, Ampere) |
| GPU 1 | NVIDIA GTX 1080, 8 GiB, compute 6.1 (`sm_61`, Pascal) |
| Driver | NVIDIA 580.196.07 (last branch supporting Pascal + Ampere) |
| CUDA | 12.4, host compilers `gcc-13` / `g++-13` |
| llama.cpp | tag `b13171`, build 13171, commit `88405c1`, built locally with `GGML_CUDA=ON` and `CMAKE_CUDA_ARCHITECTURES="61-real;86-real"` |
| Quantization | `Qwen4-35B-A3B-Q4_K_M` (official `ggml-org` GGUF, 3 shards, ~33 GB) |
| Serving | `llama-server` in router mode, loopback `127.0.0.1:33137`, 64K context, `tensor-split=0.9,0.8`, `cpu-moe=on`, 9000 MiB expert cache |
| Agent | Hermes CLI → `llama-server` router → one resident model |
| Measured | ~8.3 GiB VRAM on the 3080, ~7.2 GiB on the 1080; ~36 tok/s decode on a cold 4-token prompt |

```text
Hermes CLI (OpenAI-compatible client)
        │  http://127.0.0.1:33137/v1
        ▼
llama-server router (user systemd service)
        │  chooses preset, unloads idle model
        ▼
llama-server child (one model, 64K ctx)
        ├─ RTX 3080  sm_86  ~8.3 GiB
        └─ GTX 1080  sm_61  ~7.2 GiB
              expert weights backed by system RAM (cpu-moe)
```

The router and preset setup live in a separate repo:
[`llama-server`](https://github.com/algisbernatovics/llama-server).

### Building llama.cpp for both cards

The full verified build and tuning guide is in
[`docs/build-llama-cpp-dual-gpu.md`](docs/build-llama-cpp-dual-gpu.md). Short
version:

```bash
cmake -B build \
  -DGGML_CUDA=ON \
  -DCMAKE_BUILD_TYPE=Release \
  -DCMAKE_CUDA_ARCHITECTURES="61-real;86-real" \
  -DCMAKE_C_COMPILER=gcc-13 \
  -DCMAKE_CXX_COMPILER=g++-13 \
  -DCMAKE_CUDA_HOST_COMPILER=g++-13 \
  -DLLAMA_BUILD_NUMBER=13171
cmake --build build --target llama-server -j 18
```

Verify `sm_61` and `sm_86` cubins with `cuobjdump -lelf build/bin/libggml-cuda.so`
before trusting a load.

## Project layout

```text
app/
  page.tsx          game state, loop, input, canvas rendering
  layout.tsx        metadata and shell
  globals.css       dark UI styles
prompts/snake.md    the prompt used for the run
docs/               dual-GPU llama.cpp build and tuning notes
assets/             screenshot
```

## Review notes and limits

- The generated app is intentionally unchanged in behaviour. `next.config.js`
  still sets `eslint.ignoreDuringBuilds: true` from the generated run; this repo
  does not add an ESLint config, and CI runs TypeScript and a production build.
- Best score uses `localStorage`, so it is per browser profile.
- `npm run typecheck` and `npm run build` pass on Node 22 with the lockfile in
  this repo.
- Live demo: <https://llama-snake.vercel.app> (Vercel, `llama-snake` project).
- Possible next steps: decouple game logic into pure functions with unit tests,
  add keyboard-focus handling for mobile browsers, improve input accessibility.

## License

[MIT](LICENSE)
