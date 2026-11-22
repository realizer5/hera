import { MessageFlags } from "discord.js";
import { isOwner } from "../utils/authorization.js";
import { isSlashCommand } from "../utils/context.js";
import { errorEmbed } from "../utils/embeds.js";
import { safeErrorReply } from "../utils/responses.js";

async function routeSelectMenu(ctx, registry, dependencies) {
    for (const [prefix, invoke] of registry.selectMenus) {
        if (ctx.customId.startsWith(prefix)) {
            await invoke(ctx, dependencies);
            return;
        }
    }
}

export async function handleInteraction(ctx, dependencies) {
    const { registry, config } = dependencies;

    try {
        if (isSlashCommand(ctx)) {
            const command = registry.commands.get(ctx.commandName);
            if (!command) return;
            if (!isOwner(config, ctx.user.id)) {
                await ctx.reply({
                    embeds: [
                        errorEmbed(
                            "Not authorized",
                            "Only the bot owner can use this command. 😎",
                            ctx.user,
                        ),
                    ],
                    flags: MessageFlags.Ephemeral,
                });
                return;
            }
            await command.invoke(ctx, ctx.user, [], dependencies);
            return;
        }

        if (ctx.isButton()) {
            const button = registry.buttons.get(ctx.customId);
            if (button) await button(ctx, dependencies);
            return;
        }

        if (ctx.isModalSubmit()) {
            const modal = registry.modals.get(ctx.customId);
            if (modal) await modal(ctx, dependencies);
            return;
        }

        if (ctx.isStringSelectMenu()) {
            await routeSelectMenu(ctx, registry, dependencies);
        }
    }
    catch (error) {
        const label = isSlashCommand(ctx)
            ? `command /${ctx.commandName}`
            : `component ${ctx.customId ?? ctx.type}`;
        await safeErrorReply(ctx, error, label);
    }
}
