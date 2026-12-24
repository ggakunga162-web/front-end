# Heritage House Museum

A museum website (fictional) built with HTML, CSS, JavaScript and Vercel serverless functions.

## Features
- Exhibits gallery, image slider, opening hours table
- "Open now / Closed" badge in East Africa Time, which an admin can override
- Visit booking form: checked in the browser and again on the server, then saved
- Admin area (`/admin.html`): password login, view/search/delete bookings, download CSV, change opening hours and status

## Files
| File | Purpose |
|---|---|
| `index.html`, `style.css`, `script.js` | Public website |
| `admin.html`, `admin.js` | Admin area |
| `api/bookings.js` | Save a booking (public); list and delete bookings (admin) |
| `api/settings.js` | Read opening hours (public); change them (admin) |
| `api/login.js` | Admin login |
| `api/_lib.js` | Storage, password and token checks, validation |
| `dev-server.js` | Run everything locally |

## Run locally
```bash
ADMIN_PASSWORD=choose-a-strong-password node dev-server.js
```
Open http://localhost:3000 and http://localhost:3000/admin.html.
Locally, bookings are kept in memory and disappear when you stop the server.

## Deploy on Vercel
1. Import the GitHub repository in Vercel (Framework Preset: **Other**).
2. **Project Settings > Environment Variables**: add `ADMIN_PASSWORD` with a long, private password. Never put it in the code or on GitHub.
3. **Storage** tab: add an **Upstash Redis** database from the Vercel Marketplace and connect it to the project. This adds the variables `KV_REST_API_URL` and `KV_REST_API_TOKEN` (or `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`), which the code reads automatically.
4. **Redeploy** (Deployments > the latest one > Redeploy) so the new variables take effect.

Without step 3 the site still works, but bookings are lost whenever the server restarts. The admin page shows a warning in that case.

## Teamwork
Use a branch and pull request for each change. Do not commit passwords; `ADMIN_PASSWORD` lives only in Vercel.
