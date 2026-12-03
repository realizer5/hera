import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import {
    findCase,
    updateCaseReason,
} from "../services/caseStore.js";
import { sendCaseAudit } from "../utils/audit.js";
import { isSlashCommand } from "../utils/context.js";
import { errorEmbed, successEmbed } from "../utils/embeds.js";
import { readReason } from "../utils/moderationInput.js";
import { replyPrivate } from "../utils/responses.js";

export const requiredPermission = PermissionFlagsBits.ManageGuild;

const fail = (ctx, requester, title, description) =>
    replyPrivate(ctx, {
        embeds: [errorEmbed(title, description, requester)],
    });

const invoke = async (ctx, requester, args = []) => {
    if (!ctx.guild) {
        return fail(ctx, requester, "Server only", "Run this command in a server.");
    }

    const caseId = isSlashCommand(ctx)
        ? ctx.options.getInteger("case")
        : Number(args.shift());
    if (!Number.isInteger(caseId) || caseId < 1) {
        return fail(ctx, requester, "Invalid case", "Provide a valid case number.");
    }
    const reason = readReason(ctx, args);

    try {
        const existing = await findCase(ctx.guild.id, caseId);
        if (!existing) {
            return fail(ctx, requester, "Case not found", `Case **#${caseId}** does not exist.`);
        }

        const updated = await updateCaseReason(
            ctx.guild.id,
            caseId,
            reason,
            requester.id,
        );
        await sendCaseAudit(ctx, { ...updated, action: "reason" });

        return replyPrivate(ctx, {
            embeds: [
                successEmbed(
                    "Reason updated",
                    `Case **#${caseId}** now reads: ${reason}`,
                    requester,
                ),
            ],
        });
    }
    catch (error) {
        console.error("[command /reason] failed:", error);
        return fail(
            ctx,
            requester,
            "Update failed",
            "The case database is unavailable. Check `MONGODB_URI`.",
        );
    }
};

const create = () =>
    new SlashCommandBuilder()
        .setName("reason")
        .setDescription("Edit the reason on a moderation case")
        .addIntegerOption((option) =>
            option
                .setName("case")
                .setDescription("Case number")
                .setMinValue(1)
                .setRequired(true),
        )
        .addStringOption((option) =>
            option
                .setName("reason")
                .setDescription("New reason")
                .setRequired(true),
        )
        .toJSON();

export { create, invoke };
