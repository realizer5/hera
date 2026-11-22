import { SlashCommandBuilder } from "discord.js";
import { createEmbed, EMOJI } from "../utils/embeds.js";
import { resolveUser } from "../utils/resolve.js";

const invoke = async (ctx, requester, args = []) => {
    const user = (await resolveUser(ctx, args)) ?? requester;
    const embed = createEmbed({
        title: `${EMOJI.image} ${user.username}`,
        description: `Avatar for **${user.username}**`,
        image: user.displayAvatarURL({ dynamic: true, size: 512 }),
        requester,
    });
    await ctx.reply({ embeds: [embed] });
};

const create = () =>
    new SlashCommandBuilder()
        .setName("av")
        .setDescription("Display user avatar")
        .addUserOption((option) =>
            option
                .setName("user")
                .setDescription("Display a user's avatar")
                .setRequired(false),
        )
        .toJSON();

export { create, invoke };
