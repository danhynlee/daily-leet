# Daily Leet

A daily game for software engineering interview prep. Learn a concept, solve its puzzle, then recall it days later. Rounds aim for about five minutes, and you can play more than one a day.

## Run it

Needs Node 22.12 or later.

```sh
npm install
npm run dev
```

`npm run build` checks the types and builds the app. The same command runs on every pull request.

## Decisions

Only the app foundation exists so far. The rest is the agreed plan.

| Decision | Choice | Why |
| --- | --- | --- |
| Rounds | Recall puzzles, not full coding | Practises spotting the pattern and defending the tradeoff |
| New concepts | A short lesson before the puzzle | A daily puzzle alone cannot teach something you never learned |
| Missed puzzles | Return after growing gaps | Spaced review helps concepts stick |
| Rewards | Solving earns a relic with a creature asleep inside; recalling the concept later wakes it | The collection shows what you still remember |
| Streaks | One grace day a week | One busy day should not erase a habit |
| Sign-in | Play as a guest, then connect GitHub | No sign-up wall and no passwords to handle |
| Storage | Postgres on Supabase | Players, rounds and concepts are linked data |
| Scoring and rewards | Decided on the server | Players cannot grant themselves rewards |
| App | React, TypeScript, Vite | The game is one interactive screen, so it needs no server rendering |
| Hosting | Vercel | Free for non-commercial projects, with a preview for each pull request |
