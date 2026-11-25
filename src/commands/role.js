import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import { readAction } from "../utils/commandInput.js";
import { errorEmbed, successEmbed } from "../utils/embeds.js";
import { replyPrivate } from "../utils/responses.js";
import { resolveMember, resolveRole } from "../utils/resolve.js";
import { buildRoleView, selectableRoles } from "../utils/roleView.js";

export const requiredPermission = PermissionFlagsBits.ManageRoles;

const ACTIONS = new Set(["add", "remove", "manage"]);
const usage =
    "Use /role with a user, an action (add/remove/manage), and a role for " +
    "add/remove. Prefix: `.role @user add @role`.";

const fail = (ctx, requester, title, description) =>
    replyPrivate(ctx, {
        embeds: [errorEmbed(title, description, requester)],
    });

const done = (ctx, requester, title, description) =>
    replyPrivate(ctx, {
        embeds: [successEmbed(title, description, requester)],
    });

const withUserAndRole = async (ctx, requester, args) => {
    const user = await resolveMember(ctx, args);
    if (!user) {
        await fail(ctx, requester, "User not found", "Mention a valid member.");
        return null;
    }
    const role = resolveRole(ctx, args);
    if (!role) {
        await fail(ctx, requester, "Role not found", "Mention a valid role.");
        return null;
    }
    if (!role.editable) {
        await fail(
            ctx,
            requester,
            "Role locked",
            "I can't edit that role. My highest role must be above it.",
        );
        return null;
    }
    return { user, role };
};

const add = async (ctx, requester, args) => {
    const target = await withUserAndRole(ctx, requester, args);
    if (!target) return;
    const { user, role } = target;

    if (user.roles.cache.has(role.id)) {
        return fail(
            ctx,
            requester,
            "Already assigned",
            `${user} already has **${role.name}**.`,
        );
    }

    await user.roles.add(role);
    return done(
        ctx,
        requester,
        "Role added",
        `**${role.name}** was given to ${user}.`,
    );
};

const remove = async (ctx, requester, args) => {
    const target = await withUserAndRole(ctx, requester, args);
    if (!target) return;
    const { user, role } = target;

    if (!user.roles.cache.has(role.id)) {
        return fail(
            ctx,
            requester,
            "Not assigned",
            `${user} doesn't have **${role.name}**.`,
        );
    }

    await user.roles.remove(role);
    return done(
        ctx,
        requester,
        "Role removed",
        `**${role.name}** was removed from ${user}.`,
    );
};

const manage = async (ctx, requester, args) => {
    const user = await resolveMember(ctx, args);
    if (!user) {
        return fail(ctx, requester, "User not found", "Mention a valid member.");
    }

    if (selectableRoles(ctx.guild).size === 0) {
        return fail(
            ctx,
            requester,
            "No editable roles",
            "My highest role must be above the roles you want to assign.",
        );
    }

    return ctx.reply(buildRoleView(ctx, user, requester));
};

const handlers = { add, remove, manage };

const invoke = async (ctx, requester, args = []) => {
    const action = readAction(ctx, args);
    if (!action || !ACTIONS.has(action)) {
        return fail(ctx, requester, "Unknown action", usage);
    }
    return handlers[action](ctx, requester, args);
};

const create = () =>
    new SlashCommandBuilder()
        .setName("role")
        .setDescription("Add, remove, or manage a member's roles")
        .addUserOption((option) =>
            option
                .setName("user")
                .setDescription("Member to manage")
                .setRequired(true),
        )
        .addStringOption((option) =>
            option
                .setName("action")
                .setDescription("What to do")
                .setRequired(true)
                .addChoices(
                    { name: "Add a role", value: "add" },
                    { name: "Remove a role", value: "remove" },
                    { name: "Manage all roles", value: "manage" },
                ),
        )
        .addRoleOption((option) =>
            option
                .setName("role")
                .setDescription("Role to add or remove (not needed for manage)")
                .setRequired(false),
        )
        .toJSON();

export { create, invoke };
