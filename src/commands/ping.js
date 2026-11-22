import { SlashCommandBuilder } from "discord.js";
import { createEmbed, EMOJI } from "../utils/embeds.js";
import { replyPrivate } from "../utils/responses.js";

const invoke = async (ctx, requester) => {
    const responseLatency = Date.now() - ctx.createdTimestamp;
    const wsPing = ctx.client.ws.ping;
    const embed = createEmbed({
        title: `${EMOJI.clock} Pong!`,
        description: "Hera is responding.",
        requester,
    });
    embed.addFields(
        { name: "Response", value: `${responseLatency} ms`, inline: true },
        {
            name: "Gateway",
            value: wsPing >= 0 ? `${wsPing} ms` : "Connecting…",
            inline: true,
        },
    );
    await replyPrivate(ctx, { embeds: [embed] });
};

const create = () =>
    new SlashCommandBuilder()
        .setName("ping")
        .setDescription("Check bot latency")
        .toJSON();

export { create, invoke };
