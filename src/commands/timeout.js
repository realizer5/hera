import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import { sendCaseAudit } from "../utils/audit.js";
import { isSlashCommand } from "../utils/context.js";
import { errorEmbed, successEmbed } from "../utils/embeds.js";
import { readMemberTarget, readReason } from "../utils/moderationInput.js";
import { botHas } from "../utils/permissions.js";
import { replyPrivate } from "../utils/responses.js";
import { createCase } from "../services/caseStore.js";

export const requiredPermission = PermissionFlagsBits.ModerateMembers;

const MAX_MINUTES = 28 * 24 * 60;

const fail = (ctx, requester, title, description) =>
    replyPrivate(ctx, {
        embeds: [errorEmbed(title, description, requester)],
    });

const invoke = async (ctx, requester, args = []) => {
    if (!ctx.guild) {
        return fail(ctx, requester, "Server only", "Run this command in a server.");
    }
    if (!botHas(ctx, PermissionFlagsBits.ModerateMembers)) {
        return fail(
            ctx,
            requester,
            "Missing bot permission",
            "I need **Moderate Members** to time out members.",
        );
    }

    const target = await readMemberTarget(ctx, args);
    if (!target) {
        return fail(ctx, requester, "Member not found", "Mention a valid member.");
    }
    if (!target.manageable) {
        return fail(
            ctx,
            requester,
            "Member too high",
            "My highest role must be above this member.",
        );
    }

    const minutes = isSlashCommand(ctx)
        ? ctx.options.getInteger("minutes")
        : Number(args.shift());
    if (!Number.isInteger(minutes) || minutes < 0 || minutes > MAX_MINUTES) {
        return fail(
            ctx,
            requester,
            "Invalid duration",
            "Use **0-40320 minutes** (0 removes the timeout).",
        );
    }
    const reason = readReason(ctx, args);
    const durationMs = minutes === 0 ? null : minutes * 60_000;

    try {
        await target.timeout(durationMs, reason);
        const doc = await createCase({
            guildId: ctx.guild.id,
            userId: target.id,
            moderatorId: requester.id,
            action: "timeout",
            reason: minutes === 0 ? `Removed. ${reason}` : reason,
            durationMinutes: minutes,
            expiresAt: durationMs ? new Date(Date.now() + durationMs) : null,
        });
        const logged = await sendCaseAudit(ctx, doc);

        return replyPrivate(ctx, {
            embeds: [
                successEmbed(
                    minutes === 0 ? "Timeout removed" : "Member timed out",
                    `Case **#${doc.caseId}** for ${target}.` +
                        (logged ? "" : " Audit log is not configured."),
                    requester,
                ),
            ],
        });
    }
    catch (error) {
        console.error("[command /timeout] failed:", error);
        return fail(
            ctx,
            requester,
            "Timeout failed",
            "Check my role hierarchy and the case database.",
        );
    }
};

const create = () =>
    new SlashCommandBuilder()
        .setName("timeout")
        .setDescription("Time out a member or remove their timeout")
        .addUserOption((option) =>
            option.setName("user").setDescription("Member to time out").setRequired(true),
        )
        .addIntegerOption((option) =>
            option
                .setName("minutes")
                .setDescription("Duration in minutes, 0 to remove")
                .setMinValue(0)
                .setMaxValue(MAX_MINUTES)
                .setRequired(true),
        )
        .addStringOption((option) =>
            option.setName("reason").setDescription("Reason for the timeout").setRequired(true),
        )
        .toJSON();

export { create, invoke };
