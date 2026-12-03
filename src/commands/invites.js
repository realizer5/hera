import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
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

/** `pause` disables invites; `start` re-enables them. `resume` is accepted as an alias. */
const readAction = (ctx, args = []) => {
    const raw = isSlashCommand(ctx)
        ? ctx.options.getString("action", false)
        : args.shift();
    const action = raw?.toLowerCase();
    if (action === "resume") return "start";
    return action;
};

const invoke = async (ctx, requester, args = []) => {
    if (!ctx.guild) {
        return fail(ctx, requester, "This command only works in a server.");
    }
    if (!botHas(ctx, PermissionFlagsBits.ManageGuild)) {
        return fail(ctx, requester, "I need **Manage Guild** permission to change invites.");
    }

    const action = readAction(ctx, args);
    if (action !== "pause" && action !== "start") {
        return fail(ctx, requester, "Use `/invites action:pause` or `/invites action:start`.");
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
                    action === "pause" ? "Invites paused" : "Invites started",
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
        .setDescription("Pause or start server invites")
        .addStringOption((option) =>
            option
                .setName("action")
                .setDescription("Pause or start invites")
                .setRequired(true)
                .addChoices(
                    { name: "pause", value: "pause" },
                    { name: "start", value: "start" },
                ),
        )
        .addIntegerOption((option) =>
            option
                .setName("hours")
                .setDescription("Pause duration in hours (1-24, default 1)")
                .setMinValue(1)
                .setMaxValue(24)
                .setRequired(false),
        )
        .toJSON();

export { create, invoke };
