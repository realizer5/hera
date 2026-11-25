import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import {
    isChannelType,
    SLOWMODE_CHANNEL_TYPES,
} from "../utils/channels.js";
import { isSlashCommand } from "../utils/context.js";
import { errorEmbed, successEmbed } from "../utils/embeds.js";
import { channelHas } from "../utils/permissions.js";
import { replyPrivate } from "../utils/responses.js";
import { resolveChannel } from "../utils/resolve.js";

export const requiredPermission = PermissionFlagsBits.ManageChannels;

const MAX_SECONDS = 21600;

const fail = (ctx, requester, description) =>
    replyPrivate(ctx, {
        embeds: [errorEmbed("Slowmode not changed", description, requester)],
    });

const invoke = async (ctx, requester, args = []) => {
    if (!ctx.guild) {
        return fail(ctx, requester, "This command only works in a server.");
    }

    const seconds = isSlashCommand(ctx)
        ? ctx.options.getInteger("seconds")
        : Number(args.shift());
    if (!Number.isInteger(seconds) || seconds < 0 || seconds > MAX_SECONDS) {
        return fail(ctx, requester, "Use a whole number of seconds between **0 and 21600**.");
    }

    const channel = resolveChannel(ctx, args);
    if (!isChannelType(channel, SLOWMODE_CHANNEL_TYPES)) {
        return fail(ctx, requester, "Choose a text channel I can access.");
    }
    if (!channelHas(ctx, channel, PermissionFlagsBits.ManageChannels)) {
        return fail(ctx, requester, "I need **Manage Channels** in that channel.");
    }

    try {
        await channel.setRateLimitPerUser(seconds, `Slowmode by ${requester.username}`);
        return replyPrivate(ctx, {
            embeds: [
                successEmbed(
                    seconds === 0 ? "Slowmode disabled" : "Slowmode enabled",
                    seconds === 0
                        ? `${channel} is back to normal speed.`
                        : `${channel} now allows one message every **${seconds} seconds**.`,
                    requester,
                ),
            ],
        });
    }
    catch (error) {
        console.error("[command /slowmode] failed:", error);
        return fail(ctx, requester, "Discord rejected the change. Check my permissions.");
    }
};

const create = () =>
    new SlashCommandBuilder()
        .setName("slowmode")
        .setDescription("Set a text channel's slowmode")
        .addIntegerOption((option) =>
            option
                .setName("seconds")
                .setDescription("Seconds per message (0-21600, 0 disables)")
                .setMinValue(0)
                .setMaxValue(MAX_SECONDS)
                .setRequired(true),
        )
        .addChannelOption((option) =>
            option
                .setName("channel")
                .setDescription("Channel to change (defaults to this one)")
                .addChannelTypes(ChannelType.GuildText)
                .setRequired(false),
        )
        .toJSON();

export { create, invoke };
