import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import { listCases } from "../services/caseStore.js";
import { isSlashCommand } from "../utils/context.js";
import { caseListEmbed } from "../utils/caseView.js";
import { errorEmbed } from "../utils/embeds.js";
import { replyPrivate } from "../utils/responses.js";

export const requiredPermission = PermissionFlagsBits.ManageMessages;

const ID_PATTERN = /^\d{17,20}$/;

const fail = (ctx, requester, title, description) =>
    replyPrivate(ctx, {
        embeds: [errorEmbed(title, description, requester)],
    });

const invoke = async (ctx, requester, args = []) => {
    if (!ctx.guild) {
        return fail(ctx, requester, "Server only", "Run this command in a server.");
    }

    let userId;
    let limit;

    if (isSlashCommand(ctx)) {
        userId = ctx.options.getUser("user")?.id ?? null;
        limit = ctx.options.getInteger("limit") ?? 10;
    }
    else {
        const mentioned = ctx.mentions.users.first();
        const idArg = args.find((value) => ID_PATTERN.test(value));
        const limitArg = args.find(
            (value) => /^\d+$/.test(value) && value !== idArg,
        );
        userId = mentioned?.id ?? idArg ?? null;
        limit = limitArg ? Number(limitArg) : 10;
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 25) {
        return fail(
            ctx,
            requester,
            "Invalid limit",
            "Show between **1 and 25** cases.",
        );
    }

    try {
        const docs = await listCases(ctx.guild.id, userId, limit);
        if (!docs.length) {
            return fail(ctx, requester, "No cases", "No cases match that search.");
        }
        return replyPrivate(ctx, {
            embeds: [caseListEmbed(docs, requester, userId)],
        });
    }
    catch (error) {
        console.error("[command /cases] failed:", error);
        return fail(
            ctx,
            requester,
            "Cases unavailable",
            "The case database is unavailable. Check `MONGODB_URI`.",
        );
    }
};

const create = () =>
    new SlashCommandBuilder()
        .setName("cases")
        .setDescription("Show recent moderation cases")
        .addUserOption((option) =>
            option
                .setName("user")
                .setDescription("Only show cases for this user")
                .setRequired(false),
        )
        .addIntegerOption((option) =>
            option
                .setName("limit")
                .setDescription("Number of cases to show (1-25)")
                .setMinValue(1)
                .setMaxValue(25)
                .setRequired(false),
        )
        .toJSON();

export { create, invoke };
