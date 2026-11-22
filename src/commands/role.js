import {
    ActionRowBuilder,
    SlashCommandBuilder,
    StringSelectMenuBuilder,
} from "discord.js";
import { readSubcommand } from "../utils/commandInput.js";
import { actorId } from "../utils/context.js";
import { createEmbed, EMOJI, errorEmbed, successEmbed } from "../utils/embeds.js";
import { replyPrivate } from "../utils/responses.js";
import { resolveMember, resolveRole } from "../utils/resolve.js";

export const prefix = "role_select:";

const usage = "Use /role add|remove|manage (or .role add|remove|manage)";

const fail = (ctx, requester, title, description) =>
    replyPrivate(ctx, {
        embeds: [errorEmbed(title, description, requester)],
    });

const done = (ctx, requester, title, description) =>
    replyPrivate(ctx, {
        embeds: [successEmbed(title, description, requester)],
    });

const add = async (ctx, requester, args) => {
    const user = await resolveMember(ctx, args);
    const role = resolveRole(ctx, args);

    if (!user || !role) {
        return fail(ctx, requester, "Role not found", "User or role not found.");
    }
    if (!role.editable) {
        return fail(
            ctx,
            requester,
            "Role locked",
            "I can't edit that role. My highest role must be above it.",
        );
    }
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
    const user = await resolveMember(ctx, args);
    const role = resolveRole(ctx, args);

    if (!user || !role) {
        return fail(ctx, requester, "Role not found", "User or role not found.");
    }
    if (!role.editable) {
        return fail(
            ctx,
            requester,
            "Role locked",
            "I can't edit that role. My highest role must be above it.",
        );
    }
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

    const roles = ctx.guild.roles.cache.filter(
        (role) => role.name !== "@everyone" && role.editable,
    );
    if (roles.size === 0) {
        return fail(
            ctx,
            requester,
            "No editable roles",
            "My highest role must be above the roles you want to assign.",
        );
    }

    const embed = createEmbed({
        title: `${EMOJI.role} Manage roles for ${user.user.username}`,
        description:
            "Tick the roles you want this member to have, then press **Submit**.",
        image: user.displayAvatarURL({ dynamic: true, size: 128 }),
        requester,
    });

    const menu = new StringSelectMenuBuilder()
        .setCustomId(`${prefix}${user.id}:${actorId(ctx)}`)
        .setPlaceholder("Choose roles (up to 5)")
        .setMaxValues(Math.min(5, roles.size))
        .setOptions(
            roles
                .map((role) => ({
                    label: role.name,
                    value: role.id,
                    default: user.roles.cache.has(role.id),
                }))
                .slice(0, 25),
        );

    return ctx.reply({
        embeds: [embed],
        components: [new ActionRowBuilder().addComponents(menu)],
    });
};

const actions = { add, remove, manage };

const invoke = async (ctx, requester, args = []) => {
    const action = readSubcommand(ctx, args);
    const handler = actions[action];
    if (!handler) {
        return fail(
            ctx,
            requester,
            "Unknown action",
            usage,
        );
    }
    await handler(ctx, requester, args);
};

const withUserAndRole = (subcommand) =>
    subcommand
        .addUserOption((option) =>
            option
                .setName("user")
                .setDescription("User to manage")
                .setRequired(true),
        )
        .addRoleOption((option) =>
            option
                .setName("role")
                .setDescription("Role to use")
                .setRequired(true),
        );

const create = () =>
    new SlashCommandBuilder()
        .setName("role")
        .setDescription("Manage user roles")
        .addSubcommand((sub) =>
            withUserAndRole(
                sub.setName("add").setDescription("Give a role to a user"),
            ),
        )
        .addSubcommand((sub) =>
            withUserAndRole(
                sub.setName("remove").setDescription("Remove a role from a user"),
            ),
        )
        .addSubcommand((sub) =>
            sub
                .setName("manage")
                .setDescription("Manage all roles of a user")
                .addUserOption((option) =>
                    option
                        .setName("user")
                        .setDescription("User to manage")
                        .setRequired(true),
                ),
        )
        .toJSON();

export { create, invoke };
