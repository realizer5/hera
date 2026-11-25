import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import { createEmbed, EMOJI } from "../utils/embeds.js";

export const requiredPermission = PermissionFlagsBits.ManageGuild;

const invoke = async (ctx, requester) => {
    const started = Bun.nanoseconds();
    const latency = Date.now() - (ctx.createdTimestamp ?? Date.now());
    const processing = Number(Bun.nanoseconds() - started) / 1e6;

    await ctx.reply({
        embeds: [
            createEmbed({
                title: `${EMOJI.pulse} Pong!`,
                description:
                    `**${latency} ms** gateway latency · processed in ` +
                    `**${processing.toFixed(2)} ms**`,
                requester,
            }),
        ],
    });
};

const create = () =>
    new SlashCommandBuilder()
        .setName("ping")
        .setDescription("Check the bot's response latency")
        .toJSON();

export { create, invoke };
