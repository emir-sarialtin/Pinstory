# Social API (for issue #8)

The profile, friends and shared memory screens (issue #6) already work on an
in-browser demo store (`client/src/services/demo/socialStore.js`). Every function in
`client/src/services/socialApi.js` names the endpoint below that will replace it.
When these endpoints exist, only `socialApi.js` changes.

All endpoints need login (`Authorization: Bearer <token>`). "me" is the logged-in user.

## Privacy rules (must be checked on the server)

- The owner always sees all of their memories.
- People on an approved shared memory always see that memory.
- Everyone else: first the **map** privacy must allow them, then the **memory** privacy must.
  - `public`: anyone, `friends`: accepted friends only, `private`: nobody.
- A memory with `photoHidden: true` is sent to others **without** `photoUrl`. Do not just flag it.
- The "was there" list is only ever returned to its own user.

## Objects

```js
User      { id, username, name, bio, avatarUrl }               // + mapPrivacy for me
Relation  'self' | 'none' | 'friends' | 'sent' | 'received'    // seen from me
Memory    { id, ownerId, title, date: 'YYYY-MM-DD', lat, lng, placeName, emotion,
            privacy, photoUrl, photoHidden /* owner only */, note, people,
            owner: User, isOwner, wasThere, sharedStatus: null | 'pending' | 'approved' | 'rejected',
            sharedWith: User[], contributions: [{ id, userId, user: User, note, createdAt }] }
```

## Endpoints

| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/api/profile/me` | | User + `mapPrivacy` |
| PUT | `/api/profile/me` | `{ name?, bio?, avatarUrl?, mapPrivacy? }` | User + `mapPrivacy` |
| GET | `/api/users/search?q=` | | `(User + relation)[]`, without me |
| GET | `/api/friends` | | `{ friends, incoming, outgoing }`, each `(User + relation)[]` |
| POST | `/api/friends/requests` | `{ userId }` | relation. If they already asked me, this accepts. |
| POST | `/api/friends/requests/:userId/accept` | | `'friends'` |
| DELETE | `/api/friends/:userId` | | `'none'`. Also declines or cancels a pending request. |
| GET | `/api/users/:id/map` | | `{ user, relation, canSee, memories: Memory[] }`, only what me may see, including memories shared with that user |
| GET | `/api/memories` | | my Memory[] |
| PATCH | `/api/memories/:id/privacy` | `{ privacy?, photoHidden? }` | Memory (owner only) |
| PUT / DELETE | `/api/memories/:id/was-there` | | Memory |
| GET | `/api/me/was-there` | | Memory[]. Drops memories I can no longer see. |
| POST | `/api/memories/:id/share-requests` | | Memory. Also marks "was there". A rejected request can be sent again. |
| GET | `/api/me/share-requests` | | `[{ id, requester: User, memory: Memory }]`, pending, on my memories |
| POST | `/api/share-requests/:id/approve` and `/reject` | | `'approved'` / `'rejected'` (owner only) |
| GET | `/api/me/shared-memories` | | Memory[] I own or joined, with at least one other person |
| POST | `/api/memories/:id/contributions` | `{ note }` | Memory. Owner or approved person only; one note per person, a new one replaces it. |

## Suggested tables

`friendships (id, from_id, to_id, status)`, `was_there (user_id, memory_id)`,
`share_requests (id, memory_id, requester_id, status)`,
`memory_contributions (id, memory_id, user_id, note, photo_url, created_at)`,
`users.map_privacy`, `memories.photo_hidden`.
