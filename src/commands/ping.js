import { MessageFlags, SlashCommandBuilder } from "discord.js";
import createEmbed from "../utils/createEmbed";

const invoke = async (ctx, requester) => {
    const responseLatency = Date.now() - ctx.createdTimestamp;
    const embed = createEmbed({ title: "Pong!", requester });
    embed.addFields({
        name: "Response Latency",
        value: `${responseLatency} ms`,
        inline: true,
    });
    const payload = { embeds: [embed], flags: MessageFlags.Ephemeral };
    await ctx.reply(payload);
};

const create = () => {
    const command = new SlashCommandBuilder()
        .setName("ping")
        .setDescription("Check bot latency");
    return command.toJSON();
};

export { create, invoke };
