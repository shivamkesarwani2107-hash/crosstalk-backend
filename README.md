# CrossTalk API

Node.js, Express, MongoDB and Socket.IO backend for the CrossTalk React client.

## Requirements
- Node.js 20+
- MongoDB local instance or MongoDB Atlas
- npm

## Setup

```powershell
npm install
Copy-Item .env.example .env
```

Edit `.env` with your own private values:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/crosstalk
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:3000
```

Never commit `.env` or share database credentials/JWT secrets.

Start development server:

```bash
npm run dev
```

Health check: `GET http://localhost:5000/api/health`

## REST API

All routes are prefixed with `/api`. Authenticated requests use an HTTP-only `token` cookie; the middleware also accepts a Bearer token for API clients.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Health check |
| POST | `/auth/signup` | Create account |
| POST | `/auth/login` | Login |
| GET | `/auth/me` | Current session |
| POST | `/auth/logout` | Logout |
| GET | `/users/search?q=name` | Find users |
| GET | `/conversations` | List conversations |
| POST | `/conversations/:userId` | Create/get direct chat |
| GET | `/conversations/:conversationId/messages` | Fetch message history |
| PATCH | `/conversations/:conversationId/read` | Mark incoming messages read |

## Socket.IO events

Authentication uses the same session cookie.

Client to server:
- `conversation:join`
- `message:send`
- `typing:start`
- `typing:stop`

Server to client:
- `message:new`
- `messages:read`
- `typing:update`
- `presence:update`

Message writes are persisted to MongoDB before broadcasting. Socket.IO is transport, not storage.

## Data flow

1. React calls REST endpoints through `src/api.js`.
2. Express routes apply auth middleware for private endpoints.
3. Controllers validate input and use Mongoose models.
4. MongoDB stores users, direct conversations and messages.
5. Socket.IO authenticates the same cookie and verifies conversation membership before joining rooms.
6. Sending a message creates a MongoDB document, updates conversation activity, then broadcasts the persisted message.

## Scope and limitations

Current implementation supports signup/login/logout, session restore, user search, one-to-one conversations, message history, read marking, text messages, typing indicators and basic online presence.

Not implemented: group chats, attachment uploads, push notifications, end-to-end encryption, robust multi-device delivery guarantees, production monitoring and horizontal Socket.IO scaling. Do not describe the app as end-to-end encrypted.

## Production hardening still required

Use HTTPS, secure cookie settings, a strict production CORS allowlist, rate limits for auth and message endpoints, integration/browser tests, backups, monitoring, and a shared Socket.IO adapter before horizontal scaling.
