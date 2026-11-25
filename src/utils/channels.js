import { ChannelType } from "discord.js";

export const LOCKABLE_CHANNEL_TYPES = new Set([
    ChannelType.GuildText,
    ChannelType.GuildAnnouncement,
]);

/** Slowmode is only implemented on TextChannel; announcement channels no-op it. */
export const SLOWMODE_CHANNEL_TYPES = new Set([ChannelType.GuildText]);

export const isChannelType = (channel, types) =>
    Boolean(channel?.guild && types.has(channel.type));
