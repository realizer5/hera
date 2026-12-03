import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import { sendCaseAudit } from "../utils/audit.js";
import { errorEmbed, successEmbed } from "../utils/embeds.js";
import { readMemberTarget, readReason } from "../utils/moderationInput.js";
import { replyPrivate } from "../utils/responses.js";
import { createCase } from "../services/caseStore.js";

export const requiredPermission = PermissionFlagsBits.ManageMessages;

const fail = (ctx, requester, title, description) =>
    replyPrivate(ctx, {
        embeds: [errorEmbed(title, description, requester)],
    });

const invoke = async (ctx, requester, args = []) => {
    if (!ctx.guild) {
        return fail(ctx, requester, "Server only", "Run this command in a server.");
    }

    const target = await readMemberTarget(ctx, args);
    if (!target) {
        return fail(ctx, requester, "Member not found", "Mention a valid member.");
    }
    const reason = readReason(ctx, args);

    try {
        const doc = await createCase({
            guildId: ctx.guild.id,
            userId: target.id,
            moderatorId: requester.id,
            action: "warn",
            reason,
        });
        const logged = await sendCaseAudit(ctx, doc);

        await target.send(`You were warned in **${ctx.guild.name}**: ${reason}`)
            .catch(() => undefined);

        return replyPrivate(ctx, {
            embeds: [
                successEmbed(
                    "Warning recorded",
                    `Case **#${doc.caseId}** for ${target}.` +
                        (logged ? "" : " Audit log is not configured."),
                    requester,
                ),
            ],
        });
    }
    catch (error) {
        console.error("[command /warn] failed:", error);
        return fail(
            ctx,
            requester,
            "Case not saved",
            "The case database is unavailable. Check `MONGODB_URI`.",
        );
    }
};

const create = () =>
    new SlashCommandBuilder()
        .setName("warn")
        .setDescription("Record a warning for a member")
        .addUserOption((option) =>
            option.setName("user").setDescription("Member to warn").setRequired(true),
        )
        .addStringOption((option) =>
            option.setName("reason").setDescription("Reason for the warning").setRequired(true),
        )
        .toJSON();

export { create, invoke };
