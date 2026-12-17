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

## Rules for us

- Never push `.env` files, only `.env.example`.
- Work on your own branch (`emir/navbar`, `burcu/map` ...) and open a pull request to `main`.
- Pull `main` before you start working each day.
