# Environment & setup checklist – LOOP & LILY

Tick each box as you go. The versions are the ones this project was built and verified with.

## 1. Required software

| Tool | Version used | Minimum | Check with |
| ---- | ------------ | ------- | ---------- |
| Node.js | 22.23.5 | 20.9 (required by Next.js 16) | `node -v` |
| npm | 10.9.9 | 10 | `npm -v` |
| Git | 2.39.1 | any recent | `git --version` |
| A code editor | VS Code recommended | | |
| A modern browser | Chrome, Edge, Firefox or Safari | | |

- [ ] `node -v` prints v20.9 or newer
- [ ] `npm -v` prints a version number
- [ ] `git --version` prints a version number

## 2. How the project was created

```bash
npx create-next-app@16.4.6 loop-and-lily \
  --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm
npm install lucide-react
```

| Choice | Value |
| ------ | ----- |
| Framework | Next.js 16.4.6 (App Router, Cache Components on) |
| Language | TypeScript 5.9 (strict mode) |
| Styling | Tailwind CSS 4.3 (design tokens in `src/app/globals.css`) |
| Linting | ESLint 9 + `eslint-config-next` |
| Folder layout | `src/` directory |
| Import alias | `@/*` → `src/*` (for example `import { formatPrice } from "@/lib/format"`) |
| Icons | `lucide-react` |
| Fonts | Cormorant Garamond + Jost via `next/font/google` (downloaded at build time, then self-hosted) |

No other dependencies were added: no UI kit, no state library and no form library.

- [ ] Project lives in `Day6/loop-and-lily/`

## 3. Install dependencies

```bash
cd loop-and-lily
npm install
```

- [ ] `npm install` finishes without errors

## 4. Environment variables

**None are required.** The store uses local demo data, has no backend, payment provider or API keys, and the
contact form doesn't send email. That's why there is no `.env.example` file.

If you add one later (for example an email API key for the contact form):

- Put real values in `.env.local`. It is already git-ignored by the `.env*` rule in `.gitignore`.
- Commit a `.env.example` containing **only placeholder values**.
- Only variables prefixed with `NEXT_PUBLIC_` reach the browser, so never put secrets in those.

## 5. Run in development

```bash
npm run dev
```

Open <http://localhost:3000>. Pages reload as you edit files.

- [ ] Home page loads with the hero and product illustrations

## 6. Quality checks

```bash
npm run type-check   # TypeScript: tsc --noEmit
npm run lint         # ESLint
npm run build        # production build (also type-checks)
npm run exercises    # runs the five JavaScript exercises
```

- [ ] `type-check` prints nothing (no errors)
- [ ] `lint` prints nothing (no problems)
- [ ] `build` ends with the route table and 36 static pages
- [ ] `exercises` prints the output of all five exercises

## 7. Run the production build

```bash
npm run build
npm run start        # serves the build on http://localhost:3000
```

## 8. Git setup

```bash
git config --global user.name  "Your Name"        # once per computer
git config --global user.email "you@example.com"

cd loop-and-lily
git init                                          # this project is its own repository
git add .
git status                                        # check: no node_modules, no .next, no .env files
git commit -m "Initial commit: build Loop & Lily Next.js application"
git log --oneline
```

`.gitignore` (from create-next-app) already excludes `node_modules/`, `.next/`, `out/`, build output,
`.env*` files and `next-env.d.ts`.

- [ ] `git status` shows a clean working tree after committing

## 9. Troubleshooting

| Problem | Fix |
| ------- | --- |
| `Port 3000 is in use` | `npm run dev -- -p 3001` |
| Styles look missing or out of date after adding new files | Stop the dev server (Ctrl+C), run `npm run dev` again and hard-refresh (Ctrl+Shift+R) |
| Fonts fail to download during `build` (offline) | Connect to the internet once; `next/font` caches them |
| "Multiple lockfiles" warning | Already fixed with `turbopack.root` in `next.config.ts` |
| Cart looks wrong | It's saved in this browser: DevTools → Application → Local Storage → delete `loop-and-lily:*` |
