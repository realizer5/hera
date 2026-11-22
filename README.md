# Hera - Discord Administration Bot

Hera is a Bun + discord.js administration bot for role management, moderation, and CAPTCHA-based member verification.

## Features

- **User & role management** — one `/role` command with `add`, `remove`, and `manage` subcommands
- **Moderation** — purge messages (1-100, slash command or `.purge 10`)
- **Interactive UI** — buttons, modals, embeds, and select menus
- **Verification** — CAPTCHA challenge with a 2-minute expiry, grants a configured role on success
- **Server info & latency** — `/server`, `/ping`, `/av`
- **Fast startup** — single Bun runtime, file-based module discovery

## Tech stack

Bun, discord.js v14, JavaScript (ESM), node-canvas for CAPTCHA images.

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
| `OWNER_ID` | User allowed to run commands |
| `OWNER_GF_ID` | Second allowed user |
| `ROLE_ID` | Role granted after verification |
| `UNVERIFIED_ROLE_ID` | Role assigned to new members |
| `PREFIX` | Prefix for message commands (default `.`) |

### Scripts

```bash
bun run dev   # development with auto-reload
bun run start # production
bun run dep   # register slash commands (run after adding/changing one)
bun run lint  # eslint
```

## Available commands

All commands are restricted to the two owner IDs in `.env`. Prefix equivalents use `PREFIX` (`.` by default).

| Slash command | Prefix | Purpose |
| --- | --- | --- |
| `/role add @user @role` | `.role add @user @role` | Give a role to a user |
| `/role remove @user @role` | `.role remove @user @role` | Remove a role from a user |
| `/role manage @user` | `.role manage @user` | Select menu to add/remove several roles at once |
| `/purge <count>` | `.purge <count>` | Delete 1-100 recent messages |
| `/verify` | `.verify` | Post the verification panel |
| `/ping` | `.ping` | Show response latency |
| `/server` | `.server` | Show server information |
| `/av [user]` | `.av [user]` | Show a user's avatar |

The verification button and captcha modal are public; only commands are owner-only.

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
│   ├── guildMemberAdd.js     # assign the unverified role
│   └── ready.js
│
├── commands/                 # slash + prefix command definitions
├── interactions/
│   ├── buttons/              # button handlers (exact customId match)
│   ├── modals/               # modal submit handlers (exact customId match)
│   └── selectMenus/          # select menu handlers (customId prefix match)
│
├── services/                 # stateful business logic (captcha store, etc.)
└── utils/                    # pure helpers (embeds, components, resolvers, replies, context)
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
   - Command: `create()` returning a `SlashCommandBuilder(...).toJSON()` (subcommands supported), and `invoke()`.
   - Button / modal: `customId` string and `invoke()`.
   - Select menu: `prefix` string and `invoke()`.
3. Run `bun run dep` if you added or changed a slash command.

Invalid modules are skipped with a `[WARN]` log instead of crashing startup.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). Licensed under [MIT](./LICENSE).
