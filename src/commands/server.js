import {
    PermissionFlagsBits,
    SlashCommandBuilder,
} from "discord.js";
import { createEmbed, EMOJI } from "../utils/embeds.js";

export const requiredPermission = PermissionFlagsBits.ManageGuild;

const VERIFICATION = ["None", "Low", "Medium", "High", "Very High"];

const count = (value) =>
    typeof value === "number" ? value.toLocaleString() : value ?? "—";

const short = (value, max) => {
    const text = String(value ?? "").replaceAll("\n", " ");
    return text.length > max ? `${text.slice(0, max - 1)}…` : text;
};

const invoke = async (ctx, requester) => {
    const guild = ctx.guild;
    const created = Math.floor(guild.createdTimestamp / 1000);

    const description = [
        `**ID** \`${guild.id}\` · **Created** <t:${created}:R>`,
        guild.description ? `> ${short(guild.description, 140)}` : null,
    ]
        .filter(Boolean)
        .join("\n");

    const embed = createEmbed({
        title: `${EMOJI.server} ${guild.name}`,
        description,
        thumbnail: guild.iconURL?.({ size: 256 }) ?? undefined,
        requester,
    });

    embed.addFields(
        {
            name: `${EMOJI.owner} Owner`,
            value: `<@${guild.ownerId}>`,
            inline: true,
        },
        {
            name: `${EMOJI.users} Members`,
            value: `**${count(guild.memberCount)}**`,
            inline: true,
        },
        {
            name: `${EMOJI.channel} Channels`,
            value: `**${count(guild.channels?.cache?.size)}**`,
            inline: true,
        },
        {
            name: `${EMOJI.role} Roles`,
            value: `**${count(guild.roles?.cache?.size)}**`,
            inline: true,
        },
        {
            name: `${EMOJI.boost} Boosts`,
            value: `**${count(guild.premiumSubscriptionCount ?? 0)}** · Level ${guild.premiumTier ?? 0}`,
            inline: true,
        },
        {
            name: `${EMOJI.shield} Verification`,
            value: `**${VERIFICATION[guild.verificationLevel] ?? "Unknown"}**`,
            inline: true,
        },
    );

    await ctx.reply({ embeds: [embed] });
};

const create = () =>
    new SlashCommandBuilder()
        .setName("server")
        .setDescription("Show information about this server")
        .toJSON();

export { create, invoke };
