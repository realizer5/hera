import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import { createCase } from "../services/caseStore.js";
import { sendCaseAudit } from "../utils/audit.js";
import { isSlashCommand } from "../utils/context.js";
import { errorEmbed, successEmbed } from "../utils/embeds.js";
import { readReason, readUserTarget } from "../utils/moderationInput.js";
import { botHas } from "../utils/permissions.js";
import { replyPrivate } from "../utils/responses.js";

export const requiredPermission = PermissionFlagsBits.BanMembers;

const MAX_DELETE_HOURS = 24 * 7;

const fail = (ctx, requester, title, description) =>
    replyPrivate(ctx, {
        embeds: [errorEmbed(title, description, requester)],
    });

const invoke = async (ctx, requester, args = []) => {
    if (!ctx.guild) {
        return fail(ctx, requester, "Server only", "Run this command in a server.");
    }
    if (!botHas(ctx, PermissionFlagsBits.BanMembers)) {
        return fail(
            ctx,
            requester,
            "Missing bot permission",
            "I need **Ban Members** to ban users.",
        );
    }

    const user = await readUserTarget(ctx, args);
    if (!user) {
        return fail(ctx, requester, "User not found", "Mention a valid user.");
    }

    const member = ctx.guild.members.cache.get(user.id);
    if (member && !member.bannable) {
        return fail(
            ctx,
            requester,
            "Member too high",
            "My highest role must be above this member.",
        );
    }

    const deleteHours = isSlashCommand(ctx)
        ? ctx.options.getInteger("delete") ?? 0
        : /^\d+$/.test(args[0] ?? "")
            ? Number(args.shift())
            : 0;
    if (
        !Number.isInteger(deleteHours) ||
        deleteHours < 0 ||
        deleteHours > MAX_DELETE_HOURS
    ) {
        return fail(
            ctx,
            requester,
            "Invalid duration",
            `Use **0-${MAX_DELETE_HOURS} hours** of message history to delete.`,
        );
    }
    const reason = readReason(ctx, args);
    const deleteMessageSeconds = deleteHours * 60 * 60;

    try {
        await ctx.guild.bans.create(user.id, { reason, deleteMessageSeconds });
        const doc = await createCase({
            guildId: ctx.guild.id,
            userId: user.id,
            moderatorId: requester.id,
            action: "ban",
            reason,
            deleteMessageSeconds,
        });
        const logged = await sendCaseAudit(ctx, doc);

        return replyPrivate(ctx, {
            embeds: [
                successEmbed(
                    "User banned",
                    `Case **#${doc.caseId}** for ${user}.` +
                        (logged ? "" : " Audit log is not configured."),
                    requester,
                ),
            ],
        });
    }
    catch (error) {
        console.error("[command /ban] failed:", error);
        return fail(
            ctx,
            requester,
            "Ban failed",
            "Check my role hierarchy and the case database.",
        );
    }
};

const create = () =>
    new SlashCommandBuilder()
        .setName("ban")
        .setDescription("Ban a user")
        .addUserOption((option) =>
            option.setName("user").setDescription("User to ban").setRequired(true),
        )
        .addStringOption((option) =>
            option.setName("reason").setDescription("Reason for the ban").setRequired(true),
        )
        .addIntegerOption((option) =>
            option
                .setName("delete")
                .setDescription("Hours of message history to delete")
                .setMinValue(0)
                .setMaxValue(MAX_DELETE_HOURS)
                .setRequired(false),
        )
        .toJSON();

export { create, invoke };
