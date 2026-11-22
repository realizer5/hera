import { MessageFlags } from "discord.js";
import { errorEmbed, successEmbed } from "../../utils/embeds.js";

const prefix = "role_select:";

const invoke = async (ctx) => {
    const [, targetId, invokerId] = ctx.customId.split(":");
    if (ctx.user.id !== invokerId) {
        await ctx.reply({
            embeds: [
                errorEmbed(
                    "Not your menu",
                    "This menu belongs to someone else.",
                    ctx.user,
                ),
            ],
            flags: MessageFlags.Ephemeral,
        });
        return;
    }

    const member = await ctx.guild.members.fetch(targetId);
    const selected = new Set(ctx.values);
    const current = new Set(member.roles.cache.keys());
    current.delete(ctx.guild.id);

    const toAdd = [...selected.difference(current)];
    const toRemove = [...current.difference(selected)];

    if (toAdd.length) await member.roles.add(toAdd);
    if (toRemove.length) await member.roles.remove(toRemove);

    await ctx.reply({
        embeds: [
            successEmbed(
                "Roles updated",
                `${toAdd.length} added · ${toRemove.length} removed`,
                ctx.user,
            ),
        ],
        flags: MessageFlags.Ephemeral,
    });
};

export { prefix, invoke };
