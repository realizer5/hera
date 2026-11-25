import { isSlashCommand } from "./context.js";

const isId = (value) => /^\d{17,20}$/.test(value ?? "");

/** Resolve a GuildMember from slash options, mentions, or a raw ID. */
export async function resolveMember(ctx, args = []) {
    if (isSlashCommand(ctx)) {
        const member = ctx.options.getMember("user");
        if (member) return member;
        const user = ctx.options.getUser("user");
        return user ? ctx.guild.members.fetch(user.id).catch(() => null) : null;
    }

    const mentioned = ctx.mentions.members.first();
    if (mentioned) return mentioned;

    const id = isId(args[0]) ? args[0] : undefined;
    return id ? ctx.guild.members.fetch(id).catch(() => null) : null;
}

/** Resolve a Role from slash options, mentions, or any raw role ID argument. */
export function resolveRole(ctx, args = []) {
    if (isSlashCommand(ctx)) {
        return ctx.options.getRole("role");
    }
    const mentioned = ctx.mentions.roles.first();
    if (mentioned) return mentioned;

    const id = args.find(
        (value) => isId(value) && ctx.guild.roles.cache.has(value),
    );
    return id ? ctx.guild.roles.cache.get(id) : null;
}

/** Resolve a GuildChannel from slash options, mentions, a raw ID, or the current channel. */
export function resolveChannel(ctx, args = []) {
    if (isSlashCommand(ctx)) {
        return ctx.options.getChannel("channel") ?? ctx.channel ?? null;
    }

    const mentioned = ctx.mentions?.channels?.first();
    if (mentioned) return mentioned;

    const id = isId(args[0]) ? args[0] : undefined;
    return (
        (id ? ctx.guild?.channels?.cache?.get(id) : null) ??
        ctx.channel ??
        null
    );
}

/** Resolve a User from slash options, mentions, or a raw ID. */
export async function resolveUser(ctx, args = []) {
    if (isSlashCommand(ctx)) {
        return ctx.options.getUser("user");
    }

    const mentioned = ctx.mentions.users.first();
    if (mentioned) return mentioned;

    const id = isId(args[0]) ? args[0] : undefined;
    return id ? ctx.client.users.fetch(id).catch(() => null) : null;
}
