import { MessageFlags } from "discord.js";
import { isSlashCommand } from "./context.js";
import { errorEmbed } from "./embeds.js";

/**
 * Ephemeral replies only exist for interactions; Message replies must not send
 * the Ephemeral flag. Both command styles share this entry point.
 */
export const replyPrivate = (ctx, payload) =>
    ctx.reply(
        isSlashCommand(ctx)
            ? { ...payload, flags: MessageFlags.Ephemeral }
            : payload,
    );

/** Log an error and reply only when Discord is still waiting for a response. */
export async function safeErrorReply(
    ctx,
    error,
    label = "interaction",
    content = "Error executing command",
) {
    console.error(`[${label}] failed:`, error);
    if (ctx.replied || ctx.deferred) return;

    try {
        await ctx.reply({
            embeds: [errorEmbed("Something went wrong", content)],
            flags: MessageFlags.Ephemeral,
        });
    }
    catch (replyError) {
        console.error("Failed to send error reply:", replyError);
    }
}
