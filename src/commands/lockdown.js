import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import { lockChannel } from "../services/lockdown.js";
import {
    isChannelType,
    LOCKABLE_CHANNEL_TYPES,
} from "../utils/channels.js";
import { errorEmbed, successEmbed } from "../utils/embeds.js";
import { channelHas } from "../utils/permissions.js";
import { replyPrivate } from "../utils/responses.js";
import { resolveChannel } from "../utils/resolve.js";

export const requiredPermission = PermissionFlagsBits.ManageChannels;

const fail = (ctx, requester, description) =>
    replyPrivate(ctx, {
        embeds: [errorEmbed("Can't lock channel", description, requester)],
    });

const invoke = async (ctx, requester, args = []) => {
    if (!ctx.guild) {
        return fail(ctx, requester, "This command only works in a server.");
    }

    const channel = resolveChannel(ctx, args);
    if (!isChannelType(channel, LOCKABLE_CHANNEL_TYPES)) {
        return fail(ctx, requester, "Choose a text channel I can access.");
    }
    if (!channelHas(ctx, channel, PermissionFlagsBits.ManageChannels)) {
        return fail(ctx, requester, "I need **Manage Channels** in that channel.");
    }

    try {
        await lockChannel(channel, `Lockdown by ${requester.username}`);
        return replyPrivate(ctx, {
            embeds: [
                successEmbed(
                    "Channel locked",
                    `${channel} is locked. Members can't send messages until you unlock it.`,
                    requester,
                ),
            ],
        });
    }
    catch (error) {
        console.error("[command /lockdown] failed:", error);
        return fail(ctx, requester, "Discord rejected the change. Check my role hierarchy.");
    }
};

const create = () =>
    new SlashCommandBuilder()
        .setName("lockdown")
        .setDescription("Stop members from sending messages in a channel")
        .addChannelOption((option) =>
            option
                .setName("channel")
                .setDescription("Channel to lock (defaults to this one)")
                .addChannelTypes(
                    ChannelType.GuildText,
                    ChannelType.GuildAnnouncement,
                )
                .setRequired(false),
        )
        .toJSON();

export { create, invoke };
