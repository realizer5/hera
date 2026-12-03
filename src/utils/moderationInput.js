import { isSlashCommand } from "./context.js";
import { resolveMember, resolveUser } from "./resolve.js";

export const readReason = (ctx, args = [], fallback = "No reason provided") => {
    const value = isSlashCommand(ctx)
        ? ctx.options.getString("reason")
        : args.join(" ");
    return value?.trim() || fallback;
};

/** Resolve a member and consume its prefix mention/ID token. */
export const readMemberTarget = async (ctx, args = []) => {
    const member = await resolveMember(ctx, args);
    if (!isSlashCommand(ctx)) args.shift();
    return member;
};

/** Resolve a user and consume its prefix mention/ID token. */
export const readUserTarget = async (ctx, args = []) => {
    const user = await resolveUser(ctx, args);
    if (!isSlashCommand(ctx)) args.shift();
    return user;
};
