# Last Flight Home

## Stack

React, Vite, and TypeScript for the browser app. Use Node.js 24, npm, and Vitest. GitHub Actions runs the same checks as local development.

## Checks

- `npm ci` installs dependencies from the lockfile.
- `npm run dev` starts the Vite development server.
- `npm run test` runs Vitest once and exits.
- `npm run build` type-checks the project and builds it into `dist/`.

## Conventions

- Keep app code in `src/` and place tests next to the code they cover as `*.test.ts` or `*.test.tsx`.
- Keep dispatch and scoring logic independent of React so it can be tested with fixed inputs.
- Use fictional scenarios and keep game outcomes deterministic for the same scenario and decisions.
- Commit `package-lock.json` with dependency changes. Leave `node_modules/` and `dist/` out of version control.
