import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import { unlockChannel } from "../services/lockdown.js";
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
        embeds: [errorEmbed("Can't unlock channel", description, requester)],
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
        await unlockChannel(channel, `Unlock by ${requester.username}`);
        return replyPrivate(ctx, {
            embeds: [
                successEmbed(
                    "Channel unlocked",
                    `${channel} is open again. Previous permissions were restored.`,
                    requester,
                ),
            ],
        });
    }
    catch (error) {
        console.error("[command /unlock] failed:", error);
        return fail(ctx, requester, "Discord rejected the change. Check my role hierarchy.");
    }
};

const create = () =>
    new SlashCommandBuilder()
        .setName("unlock")
        .setDescription("Restore members' access to a locked channel")
        .addChannelOption((option) =>
            option
                .setName("channel")
                .setDescription("Channel to unlock (defaults to this one)")
                .addChannelTypes(
                    ChannelType.GuildText,
                    ChannelType.GuildAnnouncement,
                )
                .setRequired(false),
        )
        .toJSON();

export { create, invoke };
