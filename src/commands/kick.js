import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import { createCase } from "../services/caseStore.js";
import { sendCaseAudit } from "../utils/audit.js";
import { errorEmbed, successEmbed } from "../utils/embeds.js";
import { readMemberTarget, readReason } from "../utils/moderationInput.js";
import { botHas } from "../utils/permissions.js";
import { replyPrivate } from "../utils/responses.js";

export const requiredPermission = PermissionFlagsBits.KickMembers;

const fail = (ctx, requester, title, description) =>
    replyPrivate(ctx, {
        embeds: [errorEmbed(title, description, requester)],
    });

const invoke = async (ctx, requester, args = []) => {
    if (!ctx.guild) {
        return fail(ctx, requester, "Server only", "Run this command in a server.");
    }
    if (!botHas(ctx, PermissionFlagsBits.KickMembers)) {
        return fail(
            ctx,
            requester,
            "Missing bot permission",
            "I need **Kick Members** to remove members.",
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
    const reason = readReason(ctx, args);

    try {
        await target.kick(reason);
        const doc = await createCase({
            guildId: ctx.guild.id,
            userId: target.id,
            moderatorId: requester.id,
            action: "kick",
            reason,
        });
        const logged = await sendCaseAudit(ctx, doc);

        return replyPrivate(ctx, {
            embeds: [
                successEmbed(
                    "Member kicked",
                    `Case **#${doc.caseId}** for ${target}.` +
                        (logged ? "" : " Audit log is not configured."),
                    requester,
                ),
            ],
        });
    }
    catch (error) {
        console.error("[command /kick] failed:", error);
        return fail(
            ctx,
            requester,
            "Kick failed",
            "Check my role hierarchy and the case database.",
        );
    }
};

const create = () =>
    new SlashCommandBuilder()
        .setName("kick")
        .setDescription("Kick a member")
        .addUserOption((option) =>
            option.setName("user").setDescription("Member to kick").setRequired(true),
        )
        .addStringOption((option) =>
            option.setName("reason").setDescription("Reason for the kick").setRequired(true),
        )
        .toJSON();

export { create, invoke };
