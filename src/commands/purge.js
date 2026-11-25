import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import { isSlashCommand } from "../utils/context.js";
import { errorEmbed, successEmbed } from "../utils/embeds.js";
import { replyPrivate } from "../utils/responses.js";

export const requiredPermission = PermissionFlagsBits.ManageMessages;

const invoke = async (ctx, requester, args = []) => {
    const isSlash = isSlashCommand(ctx);
    const count = isSlash ? ctx.options.getInteger("count") : Number(args[0]);

    if (!Number.isInteger(count) || count < 1 || count > 100) {
        await replyPrivate(ctx, {
            embeds: [
                errorEmbed(
                    "Invalid amount",
                    "Please provide a number between **1 and 100**.",
                    requester,
                ),
            ],
        });
        return;
    }

    try {
        if (!isSlash) await ctx.delete();
        const deleted = await ctx.channel.bulkDelete(count, true);
        const embed = successEmbed(
            "Messages deleted",
            `🧹 Deleted **${deleted.size}** messages.`,
            requester,
        );

        if (isSlash) {
            await replyPrivate(ctx, { embeds: [embed] });
            return;
        }

        const sent = await ctx.channel.send({ embeds: [embed] });
        setTimeout(() => void sent.delete().catch(() => undefined), 2000);
    }
    catch (error) {
        console.error("Bulk delete error:", error);
        const embed = errorEmbed(
            "Couldn't delete messages",
            "Messages must be **under 14 days** old, and I need permission to manage messages.",
            requester,
        );

        if (!isSlash) {
            await ctx.channel.send({ embeds: [embed] });
            return;
        }
        if (ctx.deferred || ctx.replied) {
            await ctx.editReply({ embeds: [embed] });
            return;
        }
        await replyPrivate(ctx, { embeds: [embed] });
    }
};

const create = () =>
    new SlashCommandBuilder()
        .setName("purge")
        .setDescription("Delete messages")
        .addIntegerOption((option) =>
            option
                .setName("count")
                .setDescription("number of messages to delete")
                .setRequired(true),
        )
        .toJSON();

export { create, invoke };
