# What's For Dinner

**Snap your groceries. Get a week of dinners where nothing gets wasted and nothing gets boring.**

You always buy more than a recipe needs: half a bunch of cilantro, most of a block of feta, a bag of rice. What's For Dinner plans one main you shop for, then builds the next few nights from what that main leaves behind. Leftovers get turned into new dishes instead of being reheated.

## What it does

- **Plan**: generates one main plus 1–6 follow-up dinners from your pantry, using whatever is about to go bad first. Anything you need to buy goes onto the shopping list automatically.
- **Pantry**: take a photo of a receipt, your grocery haul or the fridge. Claude lists the items and estimates how long each one keeps. You can also add items by hand.
- **86 it soon**: ingredients that will go bad in the next few days, most urgent first.
- **Cook mode**: ingredients are tagged *On hand* / *Leftover* / *Buy*, and steps have checkboxes. **Mark cooked** removes the leftovers you used and logs what this meal leaves behind (with a 4-day clock), so the loop keeps going.
- **List** and **Saved recipes**.

All data stays in the browser (localStorage), so there are no accounts and no database yet. Claude runs server-side through two API routes (`/api/plan`, `/api/scan`), so your API key never reaches the browser.

## Stack

Next.js 15 (App Router) · React 19 · TypeScript · Anthropic SDK (structured output through tool use) · plain CSS. No other dependencies.

## Run locally

```bash
npm install
cp .env.example .env.local   # add ANTHROPIC_API_KEY
npm run dev                  # http://localhost:3000
```

## Deploy to Vercel

1. Push this repo to GitHub.
2. In Vercel: **Add New → Project → Import** the repo. The framework is detected as Next.js, so there's nothing to configure.
3. Add these environment variables:
   - `ANTHROPIC_API_KEY` (required)
   - `APP_PASSCODE` (strongly recommended). Without it, anyone who finds the URL can spend your API credits. Enter the same passcode once on each phone under Settings.
   - `ANTHROPIC_MODEL` (optional; defaults to `claude-sonnet-5-5`)
4. Click Deploy. On your phone, open the URL and use **Add to Home Screen** to get an app-like icon.

The API routes set `maxDuration = 60`, which is enough for a full plan on Vercel's Hobby tier. Photos are resized in the browser before upload so they stay under Vercel's 4.5 MB request limit.

## Roadmap

- Accounts and sync, so a household shares one pantry and plan across phones (e.g. Supabase or Vercel Postgres plus auth)
- Cookbook import: photograph pages and extract them into saved recipes
- Swap or regenerate a single night without replanning the whole run
- Per-user rate limiting before opening it to the public
