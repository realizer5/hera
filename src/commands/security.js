import {
    ChannelType,
    PermissionFlagsBits,
    SlashCommandBuilder,
} from "discord.js";
import {
    getGuildConfig,
    saveGuildConfig,
} from "../services/guildConfig.js";
import { isSlashCommand } from "../utils/context.js";
import {
    createEmbed,
    EMOJI,
    errorEmbed,
    successEmbed,
} from "../utils/embeds.js";
import { channelHas } from "../utils/permissions.js";
import { replyPrivate } from "../utils/responses.js";

export const requiredPermission = PermissionFlagsBits.ManageGuild;

const AUDIT_TYPES = new Set([
    ChannelType.GuildText,
    ChannelType.GuildAnnouncement,
]);

const fail = (ctx, requester, title, description) =>
    replyPrivate(ctx, {
        embeds: [errorEmbed(title, description, requester)],
    });

const invoke = async (ctx, requester) => {
    if (!ctx.guild) {
        return fail(ctx, requester, "Server only", "Run this command in a server.");
    }

    const channel = isSlashCommand(ctx)
        ? ctx.options.getChannel("log")
        : ctx.mentions.channels.first();

    if (!channel) {
        const config = await getGuildConfig(ctx.guild.id);
        const current = config.auditLogChannelId
            ? `<#${config.auditLogChannelId}>`
            : "Not configured";
        const embed = createEmbed({
            title: `${EMOJI.shield} Security setup`,
            description: "Moderation cases are sent to a private audit channel.",
            requester,
        });
        embed.addFields({
            name: "Audit channel",
            value: current,
            inline: false,
        });
        return replyPrivate(ctx, { embeds: [embed] });
    }

    if (!AUDIT_TYPES.has(channel.type)) {
        return fail(
            ctx,
            requester,
            "Invalid channel",
            "Choose a text or announcement channel.",
        );
    }
    const canAudit =
        channelHas(ctx, channel, PermissionFlagsBits.SendMessages) &&
        channelHas(ctx, channel, PermissionFlagsBits.EmbedLinks);
    if (!canAudit) {
        return fail(
            ctx,
            requester,
            "Channel locked",
            "I need **Send Messages** and **Embed Links** in that channel.",
        );
    }

    await saveGuildConfig(ctx.guild.id, { auditLogChannelId: channel.id });
    await channel
        .send({
            embeds: [
                successEmbed(
                    "Audit log connected",
                    "Moderation cases will be logged here.",
                    requester,
                ),
            ],
        })
        .catch(() => undefined);

    return replyPrivate(ctx, {
        embeds: [
            successEmbed(
                "Audit log saved",
                `${channel} is now the private audit channel.`,
                requester,
            ),
        ],
    });
};

const create = () =>
    new SlashCommandBuilder()
        .setName("security")
        .setDescription("Configure the private moderation audit channel")
        .addChannelOption((option) =>
            option
                .setName("log")
                .setDescription("Channel for private audit logs")
                .setRequired(false)
                .addChannelTypes(
                    ChannelType.GuildText,
                    ChannelType.GuildAnnouncement,
                ),
        )
        .toJSON();

export { create, invoke };
