import { isOwner } from "../utils/authorization.js";
import { errorEmbed } from "../utils/embeds.js";

export async function handleMessage(ctx, dependencies) {
    const { registry, config } = dependencies;

    if (ctx.author.bot || !ctx.content.startsWith(config.prefix)) return;

    const args = ctx.content.slice(config.prefix.length).trim().split(/\s+/);
    const name = args.shift()?.toLowerCase();
    if (!name) return;

    const command = registry.commands.get(name);
    if (!command) return;

    if (!isOwner(config, ctx.author.id)) {
        await ctx.reply({
            embeds: [
                errorEmbed(
                    "Not authorized",
                    "Only the bot owner can use this command. 😎",
                    ctx.author,
                ),
            ],
        });
        return;
    }

    try {
        await command.invoke(ctx, ctx.author, args, dependencies);
    }
    catch (error) {
        console.error(`[command .${name}] failed:`, error);
        await ctx.reply({
            embeds: [
                errorEmbed(
                    "Command failed",
                    "Something went wrong while running that command.",
                    ctx.author,
                ),
            ],
        });
    }
}
