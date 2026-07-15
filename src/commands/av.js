import { SlashCommandBuilder } from "discord.js";
import createEmbed from "../utils/createEmbed";

const invoke = async (ctx, requester, args) => {
    let user;
    if (ctx.isChatInputCommand) {
        // not calling isChatInputCommand() cuz for message this method doesn't exist thus giving error
        user = ctx.options.getUser("user");
    } else {
        user = ctx.mentions.users.first();
        if (!user && args[0]) {
            user = await ctx.client.users.fetch(args[0]);
        }
    }
    if (!user) user = requester;
    const embed = createEmbed({
        title: user.username,
        image: user.displayAvatarURL({ dynamic: true, size: 512 }),
        requester,
    });
    const payload = { embeds: [embed] };
    await ctx.reply(payload);
};

const create = () => {
    const command = new SlashCommandBuilder()
        .setName("av")
        .setDescription("Display user avatar")
        .addUserOption((option) =>
            option
                .setName("user")
                .setDescription("Display a user's avatar")
                .setRequired(false),
        );
    return command.toJSON();
};

export { create, invoke };
