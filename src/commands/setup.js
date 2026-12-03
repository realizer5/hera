import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import {
    getGuildConfig,
    saveGuildConfig,
} from "../services/guildConfig.js";
import { isSlashCommand } from "../utils/context.js";
import {
    createEmbed,
    EMOJI,
    errorEmbed,
    successEmbed,
} from "../utils/embeds.js";
import { botHas } from "../utils/permissions.js";
import { replyPrivate } from "../utils/responses.js";

export const requiredPermission = PermissionFlagsBits.ManageGuild;

const isId = (value) => /^\d{17,20}$/.test(value ?? "");

const usage =
    "Use /setup with verified_role and unverified_role. " +
    "Prefix: `.setup @Verified @Unverified [true|false]`.";

const fail = (ctx, requester, title, description) =>
    replyPrivate(ctx, {
        embeds: [errorEmbed(title, description, requester)],
    });

const boolFromPrefix = (value) => {
    if (value === undefined) return undefined;
    const normalized = value.toLowerCase();
    if (["true", "yes", "on", "1"].includes(normalized)) return true;
    if (["false", "no", "off", "0"].includes(normalized)) return false;
    return null;
};

const roleLine = (guild, roleId) => {
    if (!roleId) return "Not set";
    const role = guild.roles.cache.get(roleId);
    return role ? `${role}` : `Missing role (\`${roleId}\`)`;
};

const prefixRoles = (ctx, args) => {
    const mentioned = [...(ctx.mentions?.roles?.values() ?? [])];
    const byId = (value) => ctx.guild.roles.cache.get(value);

    const verified =
        mentioned[0] ??
        byId(args.find(isId)) ??
        null;
    const unverified =
        mentioned.find((role) => role.id !== verified?.id) ??
        byId(args.find((value) => isId(value) && value !== verified?.id)) ??
        null;

    return { verified, unverified };
};

const invoke = async (ctx, requester, args = []) => {
    if (!ctx.guild) {
        return fail(ctx, requester, "Server only", "Run this command in a server.");
    }

    const slash = isSlashCommand(ctx);
    const prefix = slash ? null : prefixRoles(ctx, args);
    const verified = slash
        ? ctx.options.getRole("verified_role")
        : prefix.verified;
    const unverified = slash
        ? ctx.options.getRole("unverified_role")
        : prefix.unverified;
    const assign = slash
        ? (ctx.options.getBoolean("assign_on_join") ?? undefined)
        : boolFromPrefix(args[2]);

    if (assign === null) {
        return fail(
            ctx,
            requester,
            "Invalid option",
            "Use `true` or `false` for assign-on-join. " + usage,
        );
    }
    if (verified && unverified && verified.id === unverified.id) {
        return fail(
            ctx,
            requester,
            "Same role selected",
            "Verified and Unverified must be two different roles.",
        );
    }

    const patch = {};
    if (verified) patch.verifiedRoleId = verified.id;
    if (unverified) patch.unverifiedRoleId = unverified.id;
    if (assign === true || assign === false) {
        patch.assignUnverifiedOnJoin = assign;
    }

    if (!Object.keys(patch).length) {
        const current = await getGuildConfig(ctx.guild.id);
        const embed = createEmbed({
            title: `${EMOJI.shield} Verification setup`,
            description: "Choose the existing roles Hera should use for verification.",
            requester,
        });
        embed.addFields(
            {
                name: "Verified role",
                value: roleLine(ctx.guild, current.verifiedRoleId),
                inline: true,
            },
            {
                name: "Unverified role",
                value: roleLine(ctx.guild, current.unverifiedRoleId),
                inline: true,
            },
            {
                name: "Assign on join",
                value: current.assignUnverifiedOnJoin ? "Enabled" : "Disabled",
                inline: true,
            },
        );
        return replyPrivate(ctx, { embeds: [embed] });
    }

    if (!botHas(ctx, PermissionFlagsBits.ManageRoles)) {
        return fail(
            ctx,
            requester,
            "Missing bot permission",
            "I need **Manage Roles** to use the verified role. " +
                "Grant it, then run /setup again.",
        );
    }
    if (verified && !verified.editable) {
        return fail(
            ctx,
            requester,
            "Verified role locked",
            "Place the Verified role below my highest role, then run /setup again.",
        );
    }
    if (unverified && !unverified.editable) {
        return fail(
            ctx,
            requester,
            "Unverified role locked",
            "Place the Unverified role below my highest role, then run /setup again.",
        );
    }

    const saved = await saveGuildConfig(ctx.guild.id, patch);
    return replyPrivate(ctx, {
        embeds: [
            successEmbed(
                "Verification setup saved",
                `Verified: ${roleLine(ctx.guild, saved.verifiedRoleId)}\n` +
                    `Unverified: ${roleLine(ctx.guild, saved.unverifiedRoleId)}\n` +
                    `Assign unverified on join: **${saved.assignUnverifiedOnJoin ? "enabled" : "disabled"}**`,
                requester,
            ),
        ],
    });
};

const create = () =>
    new SlashCommandBuilder()
        .setName("setup")
        .setDescription("Configure verification roles for this server")
        .addRoleOption((option) =>
            option
                .setName("verified_role")
                .setDescription("Existing role to grant after captcha")
                .setRequired(false),
        )
        .addRoleOption((option) =>
            option
                .setName("unverified_role")
                .setDescription("Existing role for unverified members")
                .setRequired(false),
        )
        .addBooleanOption((option) =>
            option
                .setName("assign_on_join")
                .setDescription("Assign the unverified role to new members")
                .setRequired(false),
        )
        .toJSON();

export { create, invoke };
