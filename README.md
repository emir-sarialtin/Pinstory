# Pinstory

Pin your memories on a map. SE 3355 Web Programming final project.

**Team:** Emir (design / UI), Burcu (map / interaction), Deniz (backend / DB / deploy)

## Tech stack

- **client/**: React (Vite) + Tailwind CSS, deployed on Vercel
- **server/**: Node.js + Express, PostgreSQL (Supabase), JWT auth, deployed on Render

## Folder structure

```
pinstory/
├── client/              # frontend
│   └── src/
│       ├── components/  # reusable pieces (cards, navbar ...)
│       ├── pages/       # one file per page
│       └── services/    # api calls to our server
└── server/              # backend
    └── src/
        ├── config/      # db connection
        ├── controllers/ # what each endpoint does
        ├── middleware/  # auth check etc.
        ├── models/      # sql queries per table
        └── routes/      # url -> controller
```

## Running locally

You need Node.js 20+.

**1. Server**

```bash
cd server
npm install
cp .env.example .env   # then fill in DATABASE_URL and JWT_SECRET
npm run dev
```

Check http://localhost:5000/api/health, it should say `{"status":"ok", ...}`.

**2. Client** (in another terminal)

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:5173. The home page shows if the server is reachable.

## Memory map (Anı Haritası)

Open http://localhost:5173/map. With "Örnek anılar" checked it loads sample data from
`GET /api/memories/demo`, so it works without a database or login.

- Pins are colored by emotion, nearby pins are grouped when zoomed out.
- Filters: year, emotion, person.
- Click on the map → "Buraya anı ekle" → short form → the new pin appears. For now it is only kept
  in the page (lost on refresh) until the memories API exists (issue #8).
- Expected shape of one memory from `GET /api/memories` (issue #8 should return the same):
  `{ id, title, note, date: 'YYYY-MM-DD', lat, lng, placeName, district, city, emotion, tags, people, photoUrl, musicUrl, privacy }`
  (`toMemoryJson` in `server/src/controllers/memoryController.js` already does this conversion).

## Friends, profile and shared memories

Pages: `/friends`, `/profile`, `/u/:userId` (someone's map). Until the API exists (issue #8) they run on
demo data saved in the browser. Use "Demo kullanıcı" in the top bar to act as another person (for example,
send a request as Burcu, then switch to Deniz and accept it). "Sıfırla" restores the sample data.
The endpoints and privacy rules the backend needs are in `docs/social-api.md`.

## Year review (Yıl Özeti)

Open http://localhost:5173/year-review, pick a year and press play. "Örnek anılarla dene"
uses sample data from `server/src/data/demoMemories.js`, so it works without a database or login.

- `GET /api/year-review/:year` (login needed) and `GET /api/year-review/demo/:year`
- Captions are picked by rules, no AI: special tags (`mezuniyet`, `dogum-gunu`, `kutlama`, `veda`, `vefat`)
  > the person you spent the most time with > the memory's emotion. See `server/src/services/yearReview.js`.
- Tables it needs (emotion, district, tagged people): `server/db/schema.sql` (draft).
- `server/src/services/geocode.js` fills district/city from lat/lng; call it when a memory is saved.

## Rules for us

- Never push `.env` files, only `.env.example`.
- Work on your own branch (`emir/navbar`, `burcu/map` ...) and open a pull request to `main`.
- Pull `main` before you start working each day.
