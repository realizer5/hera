import { SlashCommandBuilder } from "discord.js";
import { createEmbed, EMOJI } from "../utils/embeds.js";

const field = (emoji, name, value) => ({
    name: `${emoji} ${name}`,
    value,
    inline: true,
});

const invoke = async (ctx, requester) => {
    const guild = ctx.guild;
    const embed = createEmbed({
        title: `${EMOJI.server} ${guild.name}`,
        description: "Overview of this server.",
        image: guild.iconURL(),
        requester,
    });

    embed.addFields([
        field(EMOJI.users, "Members", guild.memberCount.toString()),
        field(
            EMOJI.clock,
            "Created",
            guild.createdAt.toLocaleDateString("de-DE", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
            }),
        ),
        field("🆔", "Server ID", guild.id),
        field("🔇", "AFK Channel", guild.afkChannel?.name ?? "None"),
        field(
            "⏱️",
            "AFK Timeout",
            `${Math.floor(guild.afkTimeout / 60)
                .toString()
                .padStart(2, "0")}:${(guild.afkTimeout % 60)
                .toString()
                .padStart(2, "0")}`,
        ),
        field("🔗", "Vanity URL", guild.vanityURLCode ?? "None"),
        field("💎", "Boosts", guild.premiumSubscriptionCount.toString()),
        field("🤝", "Partner", guild.partnered ? "Yes" : "No"),
        field(EMOJI.success, "Verified", guild.verified ? "Yes" : "No"),
    ]);

    await ctx.reply({ embeds: [embed] });
};

const create = () =>
    new SlashCommandBuilder()
        .setName("server")
        .setDescription("Display server information")
        .toJSON();

export { create, invoke };
