# Snake

Build a modern Next.js snake game. Work only inside the result folder for this run.

> This is the prompt used for the run. Absolute paths from the original local
> workspace were replaced with relative paths; the task requirements are
> unchanged.

## Where to work

Create this folder at the start and do all of the work inside it:

`results/snake/{date-time}/{model}-{ctx}/`

- `{date-time}` is the local time when this run starts, `YYYY-MM-DD-HHMM`. Use that one folder for the whole run.
- `{model}` is the model id of this chat.
- `{ctx}` is that model's `ctx-size` from `hermes-presets.ini`, written in K. Read the section whose name is this chat's model id. Divide that integer by 1024. Write the whole number plus `K`. `65536` becomes `64K`. `8192` becomes `8K`. `262144` becomes `256K`. `131072` becomes `128K` only when the file says `131072`.
- The folder name must end in `K`. A bare token count (`65536`, `131072`) is the wrong name. Do not copy a size from this task. Do not use the status bar: it divides by 1000, so `65536` shows as `65.5K`, and the folder must say `64K`.

Use that absolute path. Do not create a `workdir` directory, and do not create `results` or `workdir` again inside the model folder. Do not write the game anywhere else. Do not switch models. Do not start another session.

## The game

A Next.js app (App Router, TypeScript, React) that plays snake in the browser.

- Grid, food, growth, wall collision, and self collision.
- Arrow keys and WASD. A reverse into the snake's own neck does nothing.
- Score, best score kept in the browser, pause, and restart.
- Speed increases as the score goes up.
- On-screen controls so it can be played without a keyboard.
- A dark, finished interface: a clear board, a snake and food you can tell apart, and the score visible during play. Game over states the score and offers a new game.
- No game-engine dependency. The game loop is yours.
- `npm install` and `npm run dev` from the result folder start it.
- A short README with those two commands.

## When it is finished

When the game meets the list above, move the project files into `finished/` inside the same model-and-ctx folder:

`results/snake/{date-time}/{model}-{ctx}/finished/`

Move the files, not the model-and-ctx folder into itself. Leave that folder in place so the run stays grouped. Then stop.
