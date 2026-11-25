import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import { createEmbed, EMOJI } from "../utils/embeds.js";

export const requiredPermission = PermissionFlagsBits.ManageGuild;

const invoke = async (ctx, requester) => {
    const guild = ctx.guild;
    const embed = createEmbed({
        title: `${EMOJI.server} ${guild.name}`,
        description: `Server ID: \`${guild.id}\``,
        thumbnail: guild.iconURL({ size: 256 }) ?? undefined,
        image: guild.bannerURL({ size: 512 }) ?? undefined,
        requester,
    });
    embed.addFields(
        { name: "Owner", value: `<@${guild.ownerId}>`, inline: true },
        { name: "Members", value: guild.memberCount?.toLocaleString() ?? "—", inline: true },
        { name: "Channels", value: guild.channels.cache.size.toLocaleString(), inline: true },
        { name: "Roles", value: guild.roles.cache.size.toLocaleString(), inline: true },
        {
            name: "Boosts",
            value: `${guild.premiumSubscriptionCount ?? 0} (level ${guild.premiumTier ?? 0})`,
            inline: true,
        },
        {
            name: "Created",
            value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:R>`,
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
