import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import { buildAvatarView } from "../utils/avatarView.js";
import { resolveUser } from "../utils/resolve.js";

export const requiredPermission = PermissionFlagsBits.ManageGuild;

const invoke = async (ctx, requester, args = []) => {
    const user = (await resolveUser(ctx, args)) ?? requester;
    const member = ctx.guild
        ? (ctx.guild.members.cache.get(user.id) ??
            (await ctx.guild.members.fetch(user.id).catch(() => null)))
        : null;

    await ctx.reply(buildAvatarView(ctx, user, member, requester, "avatar"));
};

const create = () =>
    new SlashCommandBuilder()
        .setName("av")
        .setDescription("Display avatar, banner, and server images")
        .addUserOption((option) =>
            option
                .setName("user")
                .setDescription("Display a user's images")
                .setRequired(false),
        )
        .toJSON();

export { create, invoke };
