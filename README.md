# Habba

**You are the sum of your habits.**

Habba is an open-source, gamified habit tracker built with Next.js and TypeScript. Instead of a bare checklist, it treats your habits as a system you actually want to come back to: life categories, progress you can see, and rewards you choose yourself.

## Features

- **Life categories as living orbs.** Habits are grouped into categories (like Wellbeing and Purpose), each shown as an animated progress ring.
- **Your own rewards.** Define prizes that matter to you and give each one a rarity. Tag rewards to a category so unlocks pick ones that match.
- **Daily slot machine.** Spin once a day for a chance to win one of your rewards.
- **Journal.** Reflect alongside your habit tracking.
- **Progress charts.** See your week at a glance.
- **Ambient soundtrack.** A generative music engine built on the Web Audio API, tuned for mobile and paused automatically when the app is in the background.
- **Themes and language support** built in.

## Tech stack

- [Next.js](https://nextjs.org) (App Router), React and TypeScript
- Tailwind CSS and Radix UI
- Zustand for state
- Framer Motion for animation
- Recharts for charts
- Lucide icons
- Web Audio API for sound

## Getting started

```bash
git clone https://github.com/mohamedalneal/Habba.git
cd Habba
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Project structure

- `app/` – pages (home, habits, rewards and more)
- `components/` – shared UI components
- `lib/` – themes, categories, sounds and reward logic
- `store/` – app state

## Contributing

Ideas, bug reports and pull requests are welcome. Open an issue to discuss what you'd like to change.

## Author

Built by [Mohamed Alniel](https://alniel.com) in the UAE.
