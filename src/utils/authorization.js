import { PermissionFlagsBits } from "discord.js";
import { actorId } from "./context.js";

const LABELS = new Map([
    [PermissionFlagsBits.ManageRoles, "Manage Roles"],
    [PermissionFlagsBits.ManageMessages, "Manage Messages"],
    [PermissionFlagsBits.ManageChannels, "Manage Channels"],
    [PermissionFlagsBits.ManageGuild, "Manage Guild"],
    [PermissionFlagsBits.ModerateMembers, "Moderate Members"],
    [PermissionFlagsBits.KickMembers, "Kick Members"],
    [PermissionFlagsBits.BanMembers, "Ban Members"],
]);

export const permissionLabel = (bit) =>
    LABELS.get(bit) ?? "the required permission";

/** A command with no required permission is public. Administrator passes all. */
export const userHas = (ctx, bit) => {
    if (!bit) return true;
    const permissions =
        ctx.memberPermissions ??
        ctx.member?.permissions ??
        ctx.guild?.members?.cache?.get(actorId(ctx))?.permissions;
    return Boolean(permissions?.has(bit));
};
