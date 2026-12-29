# Threads by Neetu

Pre-launch brand site for Threads by Neetu, a scarf and stole brand founded by Neetu Singh and run under IKSHANA SOLUTIONS LLC, New Jersey.

The page leads with the weavers of Banaras and the chikankari artisans of Lucknow. The first collection is shown as design previews only. There is no checkout.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without `DATABASE_URL`, waitlist signups are stored in `data/waitlist.json`.

To open the private waitlist page locally:

```bash
WAITLIST_ADMIN_PASSWORD=choose-a-password npm run dev
```

Then visit http://localhost:3000/admin.

## Published app

The host provisions Postgres when `cursor-app.json` declares `"database": "postgres"`. `npm run build` applies `migrations/`. The live app reads `DATABASE_URL`.

Set this secret before sharing the admin page:

- `WAITLIST_ADMIN_PASSWORD` — the password Neetu uses at `/admin`

Neetu can then open `/admin`, sign in, and download the list as a CSV.

## Editing the pages

- Founder note: `public/index.html`, section `#founder`
- Craft cards: `public/index.html`, section `#hands`
- Collection previews: `public/images/` and the `#collection` section

The hands section describes the crafts and roles. Do not add individual artisan names, quotes, or photographs.

## Photograph

The faint background is a photograph of the ghats of Varanasi by Himanshu Singh, from Pexels: https://www.pexels.com/photo/serene-view-of-ghats-along-the-ganges-in-varanasi-32592677/

Pexels license: https://www.pexels.com/license/
