# Hera - Discord Administration Bot

Hera is a Bun + discord.js administration bot for role management, moderation, and CAPTCHA-based member verification.

## Features

- **User & role management** — one `/role` command with `user`, `action`, and optional `role`; manage mode uses visible ✅/❌ toggle buttons
- **Moderation** — purge messages, channel lockdown/unlock, invite pause/resume, and slowmode (permission-gated)
- **Private audit + cases** — warn, timeout, kick, and ban write numbered cases and post them to a private audit channel
- **Channel creation** — one `/channel` command for text, voice, and category channels, with voice user limit and bitrate options
- **Interactive UI** — buttons, modals, embeds, and select menus
- **Verification** — opt-in `/setup` picks existing roles; CAPTCHA challenges expire after 2 minutes and success grants the configured verified role
- **Server info & latency** — `/server` with compact server stats, `/ping` latency, and `/av` with buttons to switch between avatar, banner, server picture, and server icon
- **Status API** — read-only `/api/health` and `/api/status` served by the same Bun process
- **Fast startup** — single Bun runtime, file-based module discovery

## Tech stack

Bun, discord.js v14, JavaScript (ESM), node-canvas for CAPTCHA images, MongoDB for captcha persistence, per-server setup, and moderation cases, plus a small built-in HTTP status API.

## Performance notes

- Config is read through `Bun.env`, and feature modules are discovered with `Bun.Glob`.
- CAPTCHA answers are hashed with Bun's native `Bun.CryptoHasher`; the image canvas is allocated once and reused.
- Verification consumes a challenge with one atomic Mongo `findOneAndDelete` instead of a read plus delete.
- `/ping` uses `Bun.nanoseconds()` for sub-millisecond detail and replies with a single Discord API call.

## Installation

Requires [Bun](https://bun.sh).

```bash
git clone https://github.com/your-username/hera.git
cd hera
bun install
cp .env.example .env
```

Fill in `.env`:

| Variable | Purpose |
| --- | --- |
| `TOKEN` | Bot token |
| `APPLICATION_ID` | Discord application ID |
| `PREFIX` | Prefix for message commands (default `.`) |
| `MONGODB_URI` | Optional MongoDB connection string (Atlas M0 free tier works) |
| `MONGO_DB_NAME` | Database name (default `hera`) |
| `PORT` | HTTP port for the status API (Railway injects this; default `3000`) |
| `ALLOWED_ORIGINS` | Comma-separated portfolio origins allowed by browser CORS (no trailing slash) |
| `STATUS_API_TOKEN` | Optional bearer token for strict server-to-server access |

### Scripts

```bash
bun run dev   # development with auto-reload
bun run start # production
bun run dep   # register slash commands (run after adding/changing one)
bun run lint  # eslint
```

## Database (MongoDB)

Hera uses MongoDB for CAPTCHA challenges, per-server setup, and moderation cases. Set `MONGODB_URI` to an Atlas connection string; the free M0 cluster is enough. Then restart. The bot creates four collections:

- `captchas` — a TTL index on `expiresAt` (2 minutes) and a unique index on `userId`
- `guild_config` — one document per server, keyed by a unique `guildId`, with `verifiedRoleId`, `unverifiedRoleId`, `assignUnverifiedOnJoin`, `auditLogChannelId`, and `updatedAt`
- `case_counters` — one document per server with an atomic sequential `value` for case IDs
- `cases` — unique `guildId + caseId`, plus a `guildId + userId + createdAt` lookup index

The `guild_config` entry is written only when an administrator runs `/setup` or `/security`. Hera never creates verification roles and never assigns the unverified role on join unless `assignUnverifiedOnJoin` is explicitly enabled there.

Cases are private by default. They are stored in Mongo and only mirrored to the channel chosen with `/security log:#channel`; the public status API never includes case data.

Answers are stored as SHA-256 hashes, never plaintext. If `MONGODB_URI` is missing or the connection fails at startup, Hera logs a warning and keeps using local fallbacks — verification continues to work.

On Atlas, add a database user, allow network access from Railway (a `0.0.0.0/0` rule is simplest but requires a strong password), then copy the connection string into Railway's `MONGODB_URI` variable.

## Available commands

Access is based on Discord permissions only — there are no owner IDs or role IDs in `.env`. A command with no required permission is public. Administrator satisfies every check, as Discord intends. Prefix equivalents use `PREFIX` (`.` by default).

| Slash command | Prefix | Required permission |
| --- | --- | --- |
| `/role user:@member action:<add\|remove\|manage> role:@role` | `.role @member <add\|remove\|manage> [@role]` | Manage Roles |
| `/setup [verified_role] [unverified_role] [assign_on_join]` | `.setup @Verified @Unverified [true\|false]` | Manage Guild |
| `/channel <text\|voice\|category> <name> [category] [user_limit] [bitrate]` | `.channel <text\|voice\|category> <name> [category] [limit] [bitrate]` | Manage Channels |
| `/security [log:#channel]` | `.security [#channel]` | Manage Guild |
| `/warn @user reason:<text>` | `.warn @user <reason>` | Manage Messages |
| `/timeout @user minutes:<n> reason:<text>` | `.timeout @user <minutes> <reason>` | Moderate Members |
| `/kick @user reason:<text>` | `.kick @user <reason>` | Kick Members |
| `/ban @user reason:<text> [delete:<hours>]` | `.ban @user [hours] <reason>` | Ban Members |
| `/cases [user] [limit]` | `.cases [@user] [limit]` | Manage Messages |
| `/reason case:<n> reason:<text>` | `.reason <case> <reason>` | Manage Guild |
| `/purge <count>` | `.purge <count>` | Manage Messages |
| `/lockdown [#channel]` | `.lockdown [#channel]` | Manage Channels |
| `/unlock [#channel]` | `.unlock [#channel]` | Manage Channels |
| `/invites pause [hours]` | `.invites pause [hours]` | Manage Guild |
| `/invites resume` | `.invites resume` | Manage Guild |
| `/slowmode <seconds> [#channel]` | `.slowmode <seconds> [#channel]` | Manage Channels |
| `/verify` | `.verify` | Manage Guild |
| `/ping` | `.ping` | Manage Guild |
| `/server` | `.server` | Manage Guild |
| `/av [user]` | `.av [user]` | Manage Guild |

`/av` shows avatar, banner, server picture, and server icon with buttons to switch between them.

`/role` with `action:manage` opens a grid of ✅/❌ buttons — one per editable role, up to 25. Green ✅ means the member already has that role; grey ❌ means they don't. Clicking a button adds or removes the role immediately and refreshes the grid. Only the moderator who opened the menu can toggle it.

`/channel` creates text, voice, or category channels. Voice channels accept `user_limit` (`0` = unlimited) and `bitrate` in kbps; the maximum bitrate follows the server's boost level.

Use `/security log:#channel` once to set the private audit channel. Every `/warn`, `/timeout`, `/kick`, `/ban`, and `/reason` writes a numbered case in Mongo and mirrors it there. `/cases` searches those cases; `0` minutes removes a timeout and `0` hours skips message deletion on a ban.

## Verification roles

Run `/setup` once in the server and pick the existing roles with the role selectors. Hera stores their IDs in `guild_config` and uses them for captcha success. It never creates roles and never guesses by name.

New members receive the Unverified role only when `assign_on_join` was explicitly set to `true` in `/setup`; the default is `false`. Your current server has been seeded with the role IDs you supplied, with join assignment disabled.

The verification button and captcha modal stay public. Lockdown snapshots live in memory, so a restart loses them — `/unlock` then falls back to the channel's default permission state.

Hera also checks its own permissions before every moderation API call: channel commands need **Manage Channels** in that channel, and invite commands need **Manage Guild**. When a check fails, Hera replies with a clear error card instead of an API error.

## Status API

Hera serves a small read-only JSON API from the same Bun process. Railway injects `PORT`; locally the default is `3000`.

- `GET /api/health` — uptime check
- `GET /api/status` — bot display name, avatar URL, presence/activity, guild count, and uptime

From your portfolio:

```js
const res = await fetch("https://YOUR-HERA-APP.railway.app/api/status", {
    cache: "no-store",
});
const status = await res.json();
```

Set `ALLOWED_ORIGINS=https://your-portfolio.com` on Railway. Hera then sends `Access-Control-Allow-Origin` only for that exact origin and answers `403` to other browser origins. Include every origin you use, for example `https://your-portfolio.com,http://localhost:5173` for local testing.

**CORS is browser protection, not authentication.** A script can still fake an `Origin` header with curl. If you need to block everyone except your own backend, set `STATUS_API_TOKEN`, then call Hera from a small server-side proxy on your portfolio host (Cloudflare Worker, Vercel/Netlify function) with `Authorization: Bearer <token>`. Never paste that token into static frontend JavaScript; your portfolio should call its own same-origin proxy route instead.

The API contains no member usernames, member IDs, or activity feed; portfolio activity streaming can be added later without a separate backend.

## Architecture

The code is organized in layers. Each layer only imports from the layers below it.

```
src/
├── index.js                  # entry point: config → registry → client → events → login
├── client.js                 # Discord client factory
├── registry.js               # discovers and validates feature modules on disk
├── deploy-commands.js        # slash-command registration (uses the same registry)
│
├── config/
│   ├── env.js                # validated environment config (fail fast on missing vars)
│   └── constants.js          # gateway intents and module folders
│
├── events/
│   └── register.js           # maps discord.js events to handlers
│
├── handlers/                 # request routing; contains no Discord UI construction
│   ├── interaction.js        # slash commands, buttons, modals, select menus
│   ├── message.js            # prefix commands
│   ├── guildMemberAdd.js     # assign the unverified role only when setup enables it
│   └── ready.js
│
├── commands/                 # slash + prefix command definitions
├── interactions/
│   ├── buttons/              # button handlers (exact customId or prefix match)
│   ├── modals/               # modal submit handlers (exact customId match)
│   └── selectMenus/          # select menu handlers (customId prefix match)
│
├── services/                 # stateful logic (database, captcha/case stores, guild config, lockdown snapshots, status API)
└── utils/                    # helpers (embeds, authorization, permissions, channels, resolvers, avatarView, roleView, verificationRoles)
```

Dependencies are passed to modules as a `dependencies` object (`{ config, registry }`), so feature modules never read `process.env` or reach back into the client.

Incoming module signatures:

```js
// commands — args are prefix arguments with the action word already removed
invoke(ctx, requester, args, dependencies)
// buttons and modals
invoke(ctx, dependencies)
// select menus
invoke(ctx, dependencies)
```

Shared helpers for commands that work with both input styles: `readSubcommand(ctx, args)` reads a slash subcommand or consumes the first prefix argument; `replyPrivate(ctx, payload)` sends an ephemeral interaction reply or a normal message reply; `isSlashCommand(ctx)` and `actorId(ctx)` bridge the two context types.

## Adding a feature

1. Drop a file in the matching folder; the registry loads `*.js` automatically.
2. Export the expected contract:
   - Command: `create()` returning a `SlashCommandBuilder(...).toJSON()` (subcommands supported), `invoke()`, and optionally `requiredPermission = PermissionFlagsBits....` (defaults to public).
   - Button: `customId` for an exact match or `prefix` for dynamic IDs, plus `invoke()`.
   - Modal: `customId` string and `invoke()`.
   - Select menu: `prefix` string and `invoke()`.
3. Run `bun run dep` if you added or changed a slash command.

Invalid modules are skipped with a `[WARN]` log instead of crashing startup.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). Licensed under [MIT](./LICENSE).
