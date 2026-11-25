import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import { readSubcommand } from "../utils/commandInput.js";
import { isSlashCommand } from "../utils/context.js";
import { errorEmbed, successEmbed } from "../utils/embeds.js";
import { botHas } from "../utils/permissions.js";
import { replyPrivate } from "../utils/responses.js";

export const requiredPermission = PermissionFlagsBits.ManageGuild;

const HOUR_MS = 60 * 60 * 1000;

const fail = (ctx, requester, description) =>
    replyPrivate(ctx, {
        embeds: [errorEmbed("Invite update failed", description, requester)],
    });

const invoke = async (ctx, requester, args = []) => {
    if (!ctx.guild) {
        return fail(ctx, requester, "This command only works in a server.");
    }
    if (!botHas(ctx, PermissionFlagsBits.ManageGuild)) {
        return fail(ctx, requester, "I need **Manage Guild** permission to change invites.");
    }

    const action = readSubcommand(ctx, args);
    if (action !== "pause" && action !== "resume") {
        return fail(ctx, requester, "Use /invites pause or /invites resume.");
    }

    const requested = isSlashCommand(ctx)
        ? ctx.options.getInteger("hours")
        : Number(args[0]);
    const hours =
        Number.isInteger(requested) && requested >= 1 && requested <= 24
            ? requested
            : 1;

    try {
        await ctx.guild.setIncidentActions({
            invitesDisabledUntil:
                action === "pause"
                    ? new Date(Date.now() + hours * HOUR_MS)
                    : null,
        });

        return replyPrivate(ctx, {
            embeds: [
                successEmbed(
                    action === "pause" ? "Invites paused" : "Invites resumed",
                    action === "pause"
                        ? `New invites are disabled for **${hours} hour${hours === 1 ? "" : "s"}**.`
                        : "New invites are enabled again.",
                    requester,
                ),
            ],
        });
    }
    catch (error) {
        console.error("[command /invites] failed:", error);
        return fail(
            ctx,
            requester,
            "Discord rejected this. This server may not support pausing invites.",
        );
    }
};

const create = () =>
    new SlashCommandBuilder()
        .setName("invites")
        .setDescription("Pause or resume server invites")
        .addSubcommand((sub) =>
            sub
                .setName("pause")
                .setDescription("Temporarily pause new invites")
                .addIntegerOption((option) =>
                    option
                        .setName("hours")
                        .setDescription("Duration in hours (1-24, default 1)")
                        .setMinValue(1)
                        .setMaxValue(24)
                        .setRequired(false),
                ),
        )
        .addSubcommand((sub) =>
            sub.setName("resume").setDescription("Allow new invites again"),
        )
        .toJSON();

export { create, invoke };
