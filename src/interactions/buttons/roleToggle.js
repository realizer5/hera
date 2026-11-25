import { MessageFlags, PermissionFlagsBits } from "discord.js";
import { userHas } from "../../utils/authorization.js";
import { errorEmbed } from "../../utils/embeds.js";
import {
    buildRoleView,
    ROLE_TOGGLE_PREFIX,
    selectableRoles,
} from "../../utils/roleView.js";

const prefix = ROLE_TOGGLE_PREFIX;

const deny = (ctx, title, description) =>
    ctx.reply({
        embeds: [errorEmbed(title, description, ctx.user)],
        flags: MessageFlags.Ephemeral,
    });

const invoke = async (ctx) => {
    const [, targetId, requesterId, roleId] = ctx.customId.split(":");

    if (ctx.user.id !== requesterId) {
        return deny(ctx, "Not your menu", "Only the person who ran /role can toggle these roles.");
    }
    if (!userHas(ctx, PermissionFlagsBits.ManageRoles)) {
        return deny(ctx, "Missing permission", "You need **Manage Roles** to change roles.");
    }

    const guild = ctx.guild;
    const role = guild.roles.cache.get(roleId);
    if (!role || !selectableRoles(guild).has(roleId)) {
        return deny(ctx, "Role unavailable", "That role can no longer be assigned.");
    }

    const member = await guild.members.fetch(targetId).catch(() => null);
    if (!member) {
        return deny(ctx, "Member not found", "That member is no longer in the server.");
    }

    try {
        if (member.roles.cache.has(roleId)) {
            await member.roles.remove(role);
        }
        else {
            await member.roles.add(role);
        }

        const updated = await guild.members.fetch(targetId);
        await ctx.update(buildRoleView(ctx, updated, ctx.user));
    }
    catch (error) {
        console.error("[role toggle] failed:", error);
        await deny(ctx, "Role update failed", "Check my role hierarchy and permissions.");
    }
};

export { prefix, invoke };
