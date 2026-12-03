import { ChannelType, PermissionFlagsBits } from "discord.js";
import { getGuildConfig } from "../services/guildConfig.js";
import { auditEmbed } from "./caseView.js";
import { channelHas } from "./permissions.js";

const AUDIT_TYPES = new Set([
    ChannelType.GuildText,
    ChannelType.GuildAnnouncement,
]);

/** Send a case to the private audit channel. Returns false when unavailable. */
export async function sendCaseAudit(ctx, doc) {
    const guild = ctx.guild;
    const config = await getGuildConfig(guild.id);
    if (!config.auditLogChannelId) return false;

    let channel = guild.channels.cache.get(config.auditLogChannelId);
    if (!channel) {
        channel = await guild.channels
            .fetch(config.auditLogChannelId)
            .catch(() => null);
    }
    if (!channel || !AUDIT_TYPES.has(channel.type)) return false;

    const canSend =
        channelHas(ctx, channel, PermissionFlagsBits.SendMessages) &&
        channelHas(ctx, channel, PermissionFlagsBits.EmbedLinks);
    if (!canSend) return false;

    try {
        await channel.send({ embeds: [auditEmbed(doc)] });
        return true;
    }
    catch (error) {
        console.error("[audit] send failed:", error);
        return false;
    }
}
