# Naluree LMS — handoff notes

Goal: turn the Figma kit **"Naluree LMS - Kit"** (file key `tkagWZUrY0VFpxaQh4cz9T`, page `6:9` "Visual Design - Desktop") into an interactive React app that behaves like a real product, one page at a time. Match the design pixel-close at 1440×1024, and make every visible control actually work: filters, tabs, modals, saved state, and links between pages.

The user writes in Indonesian. Reply in Indonesian.

## Stack and commands

- Vite 8, React 19, TypeScript, react-router-dom v7 (`createBrowserRouter` in `src/main.tsx`). Plain CSS only: **no Tailwind**, no UI library.
- Dev server: `npm run dev` → http://localhost:5173
- Type check: `npx tsc -p .`. Build: `npx vite build`. Both must pass before you finish.
- Git repo with remote `origin` = https://github.com/hajaraswad210299-star/Naluree (branch `main`). Commit or push only when the user asks.

## Conventions (follow these)

- **Tokens** live in `src/styles/tokens.css`. Typography classes (`t-h3`, `t-h4`, `t-h5`, `t-body`, `t-body-sm`, `t-label`, `t-label-sm`, `t-caption`, `t-button`) and colour classes (`c-primary`, `c-secondary`, `c-tertiary`, `c-success`, `c-warning`, `c-error`) are in `src/styles/global.css`. Add any missing token to `tokens.css` instead of hard-coding the value.
- **Figma borders add to the layout.** A card with 20px padding in Figma uses `padding: var(--space-5)` plus a 1px border. Do not subtract 1px.
- **Icons and images:**
  - Download each Figma asset into `public/assets/icons` or `public/assets/images` with a **unique, prefixed filename** (for example `cal-live.svg`).
  - Check first that the file does not already exist, and use `cmp` to see whether an identical asset is already there to reuse.
  - **Never overwrite an existing file.** This already broke `award-on-dark.svg` once.
  - Register each icon in `src/lib/assets.ts` (`icon('name')` / `image('x.png')`) and render it with `<Icon name="…" size={…} />`.
  - Any CSS rule for cover images must use a direct-child selector (`.x > img`). Otherwise it also stretches the `<Icon>` images nested inside that block.
- **Shared components:**
  - From `src/components/ui.tsx`:
    - `Icon` and `LayeredCard` (`radius` is `'md'` or `'lg'`)
    - `Modal` (body has **no padding**, so give your content its own `padding: var(--space-5)`)
    - `Dropdown` (portal menu), `useToast`, `Divider`
  - From `src/components/AppShell.tsx`: `PageFrame` and `TopBar` (`crumbs`, `actions`).
  - Reusable CSS:
    - `.btn` and `.btn--primary` (AppShell.css)
    - `.chip-btn` and `.search-field` (`pages/courses/courses.css`)
    - `.tabs`, `.tab` and `.tab__count` (`pages/course-home/course-home.css`)
    - `.asg-card`, `.asg-status`, `.rubric__*` (`pages/assignment/assignment.css`)
    - `.result-hero*`, the dark hero card (`pages/quiz/quiz.css`)
- **Course colours:** use `src/lib/courseTone.ts` → `toneOf(courseId)`. It returns `{ bg, fg, solid }`.
- **Demo clock:** "now" is `demoNow` from `src/data/dashboard.ts` (Fri 23 Oct 2026, 09:00). Calendar and Assignment use `demoClock()` (the demo date with the real time of day) only for time-gated buttons.
- **Saved state:** `src/lib/progressStore.ts` stores state in localStorage key `naluree.progress`:
  - `completed`, `positions`, `notes`, `quizAttempts`, `quizResults`, `assignments`
  - read it with `useProgressState()` and change it with `progressActions.*`
  - Calendar course toggles are stored under `naluree.calendar.hidden`.
  - Seed data is the default whenever the store holds no value for an item.
- **Links between pages:** pass `state: { from: 'course' | 'assignments' | 'calendar' }` when opening an assignment. The breadcrumb depends on it.
- Use `aria-*` attributes, real `<button>` and `<a>` elements, and keyboard support (Esc closes popovers and modals).

## Done (all verified against Figma screenshots and tested in the browser)

| Route | File | Figma node |
|---|---|---|
| `/dashboard` | `pages/dashboard` | 2033:11929 |
| `/courses` | `pages/courses` | 2033:11885 |
| `/courses/:courseId` | `pages/course-home` | 2092:5957 |
| `/courses/:id/lessons/:n` | `pages/lesson` | 2092:6462 |
| `…/quiz`, `…/quiz/result` | `pages/quiz` | 2101:6714, 2101:7027 |
| `/assignments/:id` (draft / submitted / graded) | `pages/assignment` | 2103:4085, 4013:6216, 4013:6644 |
| `/assignments` (tabs, filters, stats, week strip) | `pages/assignments` | 4005:5649, 4009:6218 |
| `/calendar` (month grid, event popover, day panel, course toggles, .ics sync modal) | `pages/calendar` | 4017:12718, 4020:8809 |
| `/sign-in`, `/sign-in/verify`, `/sign-up`, `/sign-up/verify` (sign-in block: error, lock, 2FA, backup codes, verify email) | `pages/auth` | 4061:14956, 4062:12354, 4062:12454, 4062:12550, 4062:12647 |
| `/onboarding/profile`, `/onboarding/interests` (setup steps 1–2; saves profile, role, interests) | `pages/auth/OnboardingPages.tsx` | 4066:13387, 4066:13552 |
| `/dashboard` Getting started state (setup steps 3–5, checklist, spotlight tour) | `pages/dashboard/GettingStarted.tsx`, `SetupTour.tsx` | 2071:4195, 4066:20567, 4076:14801, 4076:15275, 4076:15690 |

Data lives in:
- `src/data/courses.ts`
- `src/data/courseDetail.ts`
- `src/data/dashboard.ts`
- `src/data/quizzes.ts`
- `src/data/assignments.ts` (13 assignments; `listFrom` hides unpublished ones)
- `src/data/calendar.ts` (live sessions and short chip labels)

## Sign-in block notes

- Auth state lives in `src/lib/authStore.ts` (localStorage `naluree.auth`). The seed is **signed in**, so every other page and the headless screenshots still open directly. App routes sit behind `RequireAuth`; the sign-in routes redirect to `/dashboard` when signed in (`pages/auth/authGuards.tsx`).
- To view the sign-in pages, use Sign out in the sidebar account menu, or set `naluree.auth` to `{"signedIn":false}`. Clear `naluree.auth` after testing too.
- Onboarding runs after Verify email (and Google sign-up), behind `RequireAuth` but outside `AppShell`. Role and interests are saved in `naluree.progress` → `onboarding` (`onboardingOf`, `progressActions.updateOnboarding`); name and photo go to the settings profile. Interests → Continue goes to `/dashboard`, which then shows **Getting started** instead of the normal dashboard (`isGettingStarted`).
- Getting started: the checklist comes from `setupChecklistOf()` in `progressStore`. Step 3 is done after any paid or free catalog order. Step 4 is ticked when you press its Start button (it opens `/calendar`), because Join only opens at certain real times. Step 5 is done once a learning goal is saved (`/progress/goal`). When all 5 are done, the normal dashboard returns.
- The tour starts automatically the first time. Skip, Esc or Finish saves `onboarding.tourDoneAt`; "Take a quick tour" opens it again. To view it: set `naluree.progress` to `{"onboarding":{"role":"switcher","interests":["Data","Design"],"completedAt":1}}` and reload.
- Known gap: the SQL for Analysts card shows "Data" (its category in the catalog data), while the design shows "Engineering".
- Demo test values are in `src/data/auth.ts` (password). The 2FA screen accepts **any** 6-digit code and any backup code (it is a demo).
- Deploy: Vercel (naluree.vercel.app). `vercel.json` rewrites every path to `index.html` so deep links like `/onboarding/profile` load the SPA.

## Next pages (not started; these routes still show `PlaceholderPage`)

Recommended order:

1. **Progress:** 4025:6006, plus states This month 4027:7011, Edit goal 4028:12258 and Empty 4029:6857
2. **Certificates:** list 4032:7031, single 4034:7354, Download 4039:14517, Share 4039:14677. The graded assignment page links to `/certificates`, using certificate `NAL-2026-004821` (UX Research).
3. **Messages:** 4041:8061, plus From assignment 4043:16145, New message 4043:16432, Empty 4043:16763. The assignment page links to `/messages?to=<grader short name>`.
4. **Discussions:** 4045:8868, thread 4046:9132, start 4046:16589, my posts 4047:9591
5. **Settings:** Profile 4049:9758, Account & security 4053:10057, Notifications 4053:10344, Learning 4054:10409, Privacy 4054:10795
6. Also not built yet: Course Catalog 2075:7360, Course Detail 2078:5101, Checkout 2079:5465, Checkout Success 2079:5884, Course Complete 2117:7278, Dashboard Getting Started 2071:4195

## Workflow per page

1. Read the design through the Figma MCP (`get_screenshot` and `get_design_context` on child frames). Save the screenshot to a temp folder to compare against.
2. Download the assets as described above, then register them.
3. Add the seed data to `src/data/*`. Derive numbers from the data instead of hard-coding them, so state changes show up across pages.
4. Build the page in `src/pages/<name>/<Name>Page.tsx` with `<name>.css`, then add the route in `src/main.tsx`.
5. Verify:
   - Take a headless screenshot at 1440×1024 and compare it with the Figma screenshot:
     `msedge --headless=new --disable-gpu --hide-scrollbars --window-size=1440,1024 --virtual-time-budget=3000 --screenshot=out.png http://localhost:5173/<route>`
   - Test the interactions in the browser.
   - Clear `localStorage.naluree.progress` after testing.
   - Make sure `tsc` and the build both pass.

## Known gaps

- The "3" badge on Assignments in the sidebar is hard-coded in `components/Sidebar.tsx`.
- The Calendar shows "Quiz 88%" on Oct 8. The design has no such chip, but it comes from the seeded quiz result.
- Middle breadcrumb items render in grey, while the design shows them darker. That is how `TopBar` already works; it is out of scope.
