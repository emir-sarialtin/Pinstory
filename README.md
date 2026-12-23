# Pinstory

Pin your memories on a map. SE 3355 Web Programming final project.

**Team:** Emir (design / UI), Burcu (map / interaction), Deniz (backend / DB / deploy)

## Live

- Site: https://pinstory.vercel.app
- API: https://pinstory-natc.onrender.com (health check: https://pinstory-natc.onrender.com/api/health)

The API runs on a free plan and sleeps when nobody uses it, so the first request can take about a minute.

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

Use Node.js 24 and npm. For a local demo, run `npm ci` then `npm run local` in server/ and `npm ci` then `npm run dev` in client/. Open http://localhost:5173 and register. PGlite keeps local data under server/.local-data. Sign in again after a restart. Local mode disables cloud uploads and geocoding. Run `npm test` in server/ for isolated API tests.

For a hosted database, apply server/db/schema.sql once as the database owner. The API connects as this owner. RLS denies direct client access.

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

Open http://localhost:5173. Register or log in to see your own globe.

## Landing page and home (globe)

`/` has two states on the same globe (`client/src/components/globe/AtlasGlobe.jsx`):

- **Not logged in:** logo, login / register buttons, slowly spinning globe with its lower half cut off.
- **Signing up:** a yellow note opens over the globe (`components/auth/RegisterForm.jsx`). Name, username, email and password
  are required, photo and bio are not. Then the globe turns once more, stops, and "İlk anını iğnele" (`FirstPin.jsx`) leads to the first memory.
- **Forgot password:** "Şifremi unuttum" in the login form (`ForgotForm.jsx`) sends a mail with a link. The link opens
  `/reset-password`, the same globe with the new password form (`ResetForm.jsx`) in front of it.
- **Logged in:** the globe stops at your memories. Nearby memories share one pin, the red thread follows them in time order.
  Zoom in (wheel, pinch or +) and the same globe goes down to street level, grouped pins separate on the way.
  One click on a note opens the memory over the globe, its song starts too. A shared pin opens its newest memory, "Önceki" and "Sonraki" go through the rest.
  Click an empty place when you are close → "Buraya anı ekle" → the "Yeni anı" window with the pin already placed.
  "Filtrele" filters by year, emotion and person.

Colors and fonts are in `client/src/index.css`. The logo is only in `client/src/components/layout/Logo.jsx`.
The globe texture (`textures/atlas.jpg`) is drawn from Natural Earth data (public domain).

## Map tiles

The close view of the globe, the small map in the form and the friends' maps all take their tiles from
`client/src/services/mapTiles.js`. On the globe a small shader recolors them to the atlas colors (`globeTiles.js`).

- Default: OpenStreetMap standard tiles, no key needed. Their usage policy asks for a visible attribution, so do not remove it.
- Optional: put a free CARTO key in `VITE_CARTO_KEY` (`client/.env`) for a calmer map with fewer details.
- `/map` was the old flat map page, it now redirects to `/`.
- Expected shape of one memory from `GET /api/memories`:
  `{ id, title, note, date: 'YYYY-MM-DD', lat, lng, placeName, district, city, emotion, tags, people, photoUrl, musicUrl, privacy }`
  (`toMemoryJson` in `server/src/controllers/memoryController.js` does this conversion).

## Memory cards, form and timeline (issue #3)

- "Anı ekle" (`/add`) opens a small window over the current screen. Title, date and place are required; text, photo, song link,
  emotion animation, people, tags and privacy are optional. Clicking the map opens the same window with the pin already placed.
- The place can be searched by name (OpenStreetMap Nominatim, only when "Bul" is pressed) or picked on the small map.
- Songs are searched by name with Apple's iTunes Search API (no key, about 20 searches per minute, `client/src/services/songs.js`).
  We save the store link in `musicUrl` and ask for the ~30 second preview again when a memory is opened. YouTube and Spotify links can still be pasted.
- An opened memory is `MemoryCard` (used on the globe and in the list), its emotion animations are in `EmotionAnimation` and `emotion.css`.
- The owner can edit and delete a memory on its card. Editing uses the same window as "Anı ekle", deleting asks once more.
- Emotion animations play once when a card opens, then only a light part keeps moving: mutluluk = sun and confetti, hüzün = rain on a window, aşk = a red thread draws a heart, nostalji = old film, heyecan = sparks, huzur = water rings. CSS only, off with reduced motion. The form shows the same animation in a small size.

## Time capsules

- The "Yeni anı" window has two kinds at the top: "Anı" and "Zaman kapsülü". It is one form (`MemoryForm.jsx`), only the date rule changes: a memory is never in the future (and at most 100 years old), a capsule never opens in the past. A capsule can go to a friend. Both can have an optional hour.
- Every capsule is one letter and one satellite. Closed capsules fly around the globe on the home screen, a little outside the brass ring, each with its own speed. There are five designs (`CapsuleShape.jsx`), which one a capsule gets comes from its id.
- Once sealed it can not be changed or opened before its time, only deleted. The server does not send the content. A user can have 20 closed capsules at most.
- When its time has come the capsule falls onto the globe and bursts (once per visit by itself, or on a click), then the envelope opens. "Mührü kır" breaks the seal, the letter comes out and the memory card opens with its song. The owner and the friend each open it for themselves.
- After that it is a normal memory in the globe and the list, dated the day it was written. The friend can remove it for themselves, the owner keeps it.
- The profile shows one capsule at a time with arrows to the next, and the "Yeni kapsül mühürle" button.
- Without an hour a capsule opens at midnight in Turkey (`DUE` in `server/src/utils.js`). Code: `client/src/components/capsule/`, `client/src/components/sky/OrbitCapsule.jsx`.
- To show it in a demo, choose today as the opening day.

## Friends, profile and shared memories

Pages: `/friends`, `/profile` (own profile), `/profile/:userId` (someone's profile, read only), `/u/:userId` (someone's map). They need a login and use the real API.

- Friends: search people, send, accept, decline or cancel requests. Friendship is mutual.
- Profile: pinned photo, name, bio, numbers (memories, cities, most felt emotion, friends) and the time
  capsules, one at a time with arrows. A capsule shakes when it can be opened. The friend count opens the
  list of friends, where a friend can be removed. Below: the shared memories as small pinned papers. The profile
  of someone else shows the shared memories the viewer has together with that person, if there are any.
- Settings ("Ayarlar" on the profile): name, username, bio, photo (cut to a square in the browser before the
  upload), background colour, public or private, whether friends may join the own memories, password (asks
  for the old one) and deleting the account (asks for the password).
- Public or private is one choice for the profile and the map. Private: only friends see them. Public: every
  signed-in user who finds the person sees them. A memory still needs its own privacy to allow it, so
  "Sadece ben" memories are never shown. Everyone can be found in the search by name and photo.
- All requests are in `client/src/services/socialApi.js`. The endpoints are listed under "Backend contract" below.

### Shared memories ("ortak anı")

A friend opens a memory and presses "Ortak ol". The owner approves or declines in the notification box. Up to
five friends can join one memory, so with its owner a memory has six people at most.

- Same view ("Aynı görünüm"): one card on every partner's map, with "Ali, Ayşe ve Can'ın ortak anısı" on it. Only
  the owner can edit it.
- Own view ("Kendi gözümden"): the partner adds their own text, photo, song and emotion. The opened card has one
  side for the owner and one for every partner who did this. A red thread with a pin stands next to the card:
  pulling it across to the other edge shows the next person's side, and after the last person the first one
  comes again. The names above the card and the arrow keys do the same. Title, place and date stay the same
  for everyone. A partner who started with the same view can switch later ("Kendi gözümden anlat").
- The map filters and the list filters have "Ortak anılar" and "Ortak olmayanlar".
- Each map and list shows the side of the person it belongs to.
- The owner's privacy decides who else sees the memory. On the partner's map it is shown only to people who may
  see that map and the memory itself, so joining never opens a memory to more people. Every partner always sees it, with all its sides.
- A partner can leave and the owner can take any partner out at any time. Unfriending ends it too. If the memory, the
  sharing or the owner's account goes away, a partner with an own view keeps that side as a normal memory on
  their own map ("Sadece ben").
- "Arkadaşlarım anılarıma ortak olabilsin" in the settings: when it is off, nobody sees "Ortak ol". Existing
  shared memories stay.
- Time capsules can not be joined, and a shared memory can not be turned into a capsule.
- The year review of the partner includes the shared memory, with their own side if they wrote one.
- Code: `client/src/components/shared/`, `client/src/services/shares.js`, `server/src/controllers/shareController.js`,
  `server/src/models/shareModel.js`. The rows are in the `participation` table with kind `shared`. The old
  "Ben de oradaydım" marks (kind `there`) are not shown anywhere any more.

## Friend search and notifications

The magnifier and the bell are in the navbar on every page (`client/src/components/friends/`).

- Magnifier: search people by name or username. The result says "Arkadaş ekle", "İstek gönderildi", "Kabul et" or "Haritasına git".
  Upper and lower case and Turkish letters do not matter ("isil" finds "Işıl").
- Bell: friend requests wait on top with "Kabul et" and "Reddet". Below them are the new memories of friends, a click opens that memory on the friend's map.
- The red number counts the waiting requests and the memories that were not seen yet. Opening the bell marks the memories as seen.
- Friends are told about a memory only when they can see it: not when the memory or the map is "Sadece ben", and never for a closed time capsule.
  Hiding a memory later, or ending the friendship, also takes it out of the box. An edit does not announce a memory again.
- The client asks for new notifications once a minute while the page is visible (`client/src/services/notifications.js`), nothing is pushed.
- "Kimler görebilir?" is a visible choice in the "Yeni anı" window, with a line that says who will see the memory and who is notified.
- A new account's map is open to friends, but every memory starts as "Sadece ben". Maps that were fully private before the public / private choice are changed to friends only when the server starts, their memories keep their own privacy.

## A friend's map

`/u/:userId` is not a page of its own. It is the home page again (`client/src/pages/Home.jsx`), so the globe stays on the screen.

- "Haritasına git" turns the globe once, our pins go away and the pins of the other person come. On top it says "Burcu'nun zihnindesin", with "Kendi haritama dön" next to it.
- Only what that person allows is shown: the server decides (`VISIBLE` in `server/src/models/memoryModel.js`). A map that is open to everyone can be visited without being friends, then only the memories marked "Herkese açık" are there.
- A closed map shows an empty globe with the note "Bu zihin kapalı" and "Arkadaş ekle".
- A memory opens in the same card as our own, with its animation and song, but without edit and delete. There are no likes and no comments.
- Nothing can be added on someone else's map, and the capsules and the year review are only on our own.
- A notification opens the memory after the globe has stopped (`/u/2?memory=15`). Our own id in the address goes back to `/`.
- Code: `client/src/components/visit/`.

## Year review (Yıl Özeti)

Open http://localhost:5173/year-review, pick a year and press play. "Örnek anılarla dene"
uses sample data from `server/src/data/demoMemories.js`, so it works without a database or login.

- `GET /api/year-review/:year` (login needed) and `GET /api/year-review/demo/:year`
- Captions are picked by rules, no AI: special tags (`mezuniyet`, `dogum-gunu`, `kutlama`, `veda`, `vefat`)
  > the person you spent the most time with > the memory's emotion. See `server/src/services/yearReview.js`.
- Tables it needs (emotion, district, tagged people): `server/db/schema.sql`.
- `server/src/services/geocode.js` fills district/city from lat/lng; call it when a memory is saved.

## Logo

The PinStory logo was designed specially for this project: a pushpin on a yellow note, with the dashed route lines of the map. Designed by Emir Sarıaltın.

![PinStory logo board](docs/logo/pinstory-logoboard.png)

- The site uses the yellow logo on the petrol colour (`logo-dark-bg.svg`) and the symbol with the red lines as the tab icon (`icon-original.svg`).
- All versions (SVG and PNG) and the design board (`pinstory-logoboard.pdf`) are in `docs/logo/`.

## Rules for us

- Never push `.env` files, only `.env.example`.
- Work on your own branch (`emir/navbar`, `burcu/map` ...) and open a pull request to `main`.
- Pull `main` before you start working each day.

## Backend contract

Prefix each route with `/api`. Send JSON and `Authorization: Bearer <token>` except for authentication, demo and health routes.

| Method and route | Request or response |
| --- | --- |
| POST /auth/register · POST /auth/login | email, password (8–72 bytes, at least 8 characters), username on registration, optional name and bio. A taken username or email gives 409 with `field`. Returns user and token for 12 hours. |
| POST /auth/forgot | Send email. Mails a link (CLIENT_URL/reset-password?token=...) that works once and for 30 minutes. Always answers 204, also for an unknown address, so nobody can find out who is a member. 5 requests in 15 minutes. 503 when no mail account is set. |
| POST /auth/reset | Send token (from the link) and password. An old, used or broken link gives 400. |
| GET /profile · PATCH /profile | Own profile with mapPrivacy, color, allowSharing, memoryCount, cityCount, topEmotion and friendCount. Edit name, username, bio, avatarKey, color and allowSharing; a taken username gives 409 with `field`. |
| PUT /profile/password | Send oldPassword and newPassword. A wrong old password gives 403. |
| DELETE /profile | Send password. Deletes the own account with its map, memories, sent capsules, friendships and stored photos. A capsule a friend sent to this user goes back to that friend. |
| GET /users?q=den · GET /users/:id | Everyone can be found by name and photo. Bio and the numbers are only sent for a public profile or to a friend, otherwise GET /users/:id has `locked: true`. |
| GET /friends · POST /friends/:id · PATCH /friends/:id · DELETE /friends/:id | List with accepted/outgoing flags, request, accept incoming, remove or cancel. Use the other user's ID. |
| GET /notifications | `{ requests: [user], memories: [{ id, seen, createdAt, memoryId, title, owner }], shareRequests: [{ memoryId, title, ownView, user }], shareAnswers: [{ memoryId, title, seen, user }] }`. Incoming friend requests, the last 20 memories friends shared, friends who ask to join a memory and the own requests that were approved. |
| PATCH /notifications/shares-seen | Marks the approved requests as seen. |
| PATCH /notifications/seen | Send lastId, the newest notification id that was shown. Marks it and the older ones as seen. |
| GET /maps · PATCH /maps/:id | Own maps. Send privacy as friends (private profile and map) or public. A new map is friends. |
| GET /memories · GET /memories?ownerId=2 · GET /memories/:id | Both map and memory must permit access. Public means visible to signed-in users. Each memory has `shared` (null or `{ partnerId, partnerName, ownView, views }`, views = the two sides when ownView is true), `canJoin` and `joinStatus` (`pending` while the viewer's request waits). |
| POST /memories · PATCH or PUT /memories/:id · DELETE /memories/:id | Required on creation: title, date (YYYY-MM-DD, not in the future, at most 100 years ago), lat, lng. Optional time (HH:MM), note (500 characters at most), people and tags (arrays of strings), placeName, emotion, musicUrl, photoKey, hidePhoto, privacy, mapId, opensOn (YYYY-MM-DD, today or later) with opensTime (HH:MM). recipientId sends a new capsule to an accepted friend. 409 when the user already has 20 closed capsules. |
| POST /memories/:id/open | Break the seal of a capsule on or after opensOn (and opensTime). Returns the memory, 423 before that. |
| POST /photos | Multipart field photo, JPEG/PNG/WebP up to 5 MiB. Store returned photoKey, use photoUrl for preview only. URLs expire in five minutes. |
| POST /videos | Multipart fields video (MP4, MOV or WebM up to 25 MiB) and poster (a JPEG frame of it, made in the browser). Returns a photoKey that is saved on a memory like the key of a photo: a memory has a photo or a video. The memory then has photoUrl (the still picture) and videoUrl (valid for six hours). The browser allows 20 seconds at most. 409 when the user already has 10 memories with a video. |
| POST /memories/:id/share | A friend asks to join. Send ownView false, or ownView true with note, photoKey, musicUrl and emotion (a note or a photo is required). 403 if the owner switched sharing off or the memory already has a partner. |
| PUT /memories/:id/share | The partner writes or replaces the own view: note, photoKey, musicUrl, emotion. |
| PATCH /memories/:id/share/:userId | The owner approves. Other open requests for the memory are dropped. |
| DELETE /memories/:id/share/:userId | The owner declines or ends it, the partner takes the request back or leaves. |
| GET /admin/stats · GET /admin/users · DELETE /admin/users/:id | Admin only, 403 for everyone else. Stats returns userCount, newUserCount (last 7 days), memoryCount and friendshipCount. Users returns each account with memoryCount, never the content of a memory. To make an admin, register the account and run `UPDATE users SET role='admin' WHERE email='...';` in the Supabase SQL editor. Open /admin in the client, or use the Yönetim link at the bottom of the profile page. |

A capsule that the viewer has not opened yet returns only id, locked, opensOn, opensTime, daysLeft, ready (its time has come), owner and recipient. Its owner and recipient see it in GET /memories. Other people's maps and the year review leave it out until the owner has opened it. DELETE by the recipient only removes it from their map. The columns and the notifications table are added when the server starts (`server/src/config/updateSchema.js`), so an existing database needs no manual step. The two hour columns (`memory_time`, `opens_time`) are optional: if the database user may not add columns, the server still starts and hours are not saved until someone runs the two `ALTER TABLE` lines at the end of `server/db/schema.sql`. Deleting a memory does not purge its stored photo. Do not reuse a private photo as a public avatar.

## Free deployment

Use render.yaml with the main branch on the Render Free plan. Supply DATABASE_URL (Supabase pooler connection, no sslmode override), CLIENT_URL (exact frontend origin), and SUPABASE_SERVICE_ROLE_KEY in Render secrets. JWT_SECRET is generated by Render. For the "Şifremi unuttum" mail add BREVO_API_KEY (Brevo > SMTP & API > API keys) and MAIL_FROM (the sender address verified at Brevo). Mails go over the Brevo HTTPS API because the free plan blocks the SMTP ports. On localhost `npm run local` prints the mail to the terminal instead. The first upload initializes a private photos bucket. Never commit keys. Set GEOCODE=off to disable sending pin coordinates to OpenStreetMap Nominatim. For Vercel use the client directory, Vite preset, VITE_API_URL set to the Render origin, and verify registration, login, and /api/health after deployment.
