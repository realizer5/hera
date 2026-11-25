import { MessageFlags } from "discord.js";
import { permissionLabel, userHas } from "../utils/authorization.js";
import { isSlashCommand } from "../utils/context.js";
import { errorEmbed } from "../utils/embeds.js";
import { safeErrorReply } from "../utils/responses.js";

async function routeButton(ctx, registry, dependencies) {
    const button = registry.buttons.get(ctx.customId);
    if (button) {
        await button(ctx, dependencies);
        return;
    }
    for (const [prefix, invoke] of registry.buttonPrefixes) {
        if (ctx.customId.startsWith(prefix)) {
            await invoke(ctx, dependencies);
            return;
        }
    }
}

async function routeSelectMenu(ctx, registry, dependencies) {
    for (const [prefix, invoke] of registry.selectMenus) {
        if (ctx.customId.startsWith(prefix)) {
            await invoke(ctx, dependencies);
            return;
        }
    }
}

export async function handleInteraction(ctx, dependencies) {
    const { registry } = dependencies;

    try {
        if (isSlashCommand(ctx)) {
            const command = registry.commands.get(ctx.commandName);
            if (!command) return;
            if (!userHas(ctx, command.permission)) {
                await ctx.reply({
                    embeds: [
                        errorEmbed(
                            "Missing permission",
                            `You need **${permissionLabel(command.permission)}** to use this command.`,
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
            await routeButton(ctx, registry, dependencies);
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
