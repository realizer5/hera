import { MessageFlags } from "discord.js";
import { AV_PREFIX, buildAvatarView } from "../../utils/avatarView.js";
import { errorEmbed } from "../../utils/embeds.js";

const prefix = AV_PREFIX;

const invoke = async (ctx) => {
    const [, key, targetId, requesterId] = ctx.customId.split(":");
    if (ctx.user.id !== requesterId) {
        await ctx.reply({
            embeds: [
                errorEmbed(
                    "Not your menu",
                    "Only the person who ran /av can switch these images.",
                    ctx.user,
                ),
            ],
            flags: MessageFlags.Ephemeral,
        });
        return;
    }

    const user = await ctx.client.users.fetch(targetId).catch(() => null);
    if (!user) return;

    const member = ctx.guild
        ? (ctx.guild.members.cache.get(targetId) ??
            (await ctx.guild.members.fetch(targetId).catch(() => null)))
        : null;

    await ctx.update(buildAvatarView(ctx, user, member, ctx.user, key));
};

export { prefix, invoke };
