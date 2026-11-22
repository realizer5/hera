import { MessageFlags } from "discord.js";
import { verifyCaptcha } from "../../services/captcha.js";
import { errorEmbed, successEmbed } from "../../utils/embeds.js";

const invoke = async (ctx, { config }) => {
    const answer = ctx.fields.getTextInputValue("answer_captcha");
    if (!verifyCaptcha(ctx.user.id, answer)) {
        await ctx.reply({
            embeds: [
                errorEmbed(
                    "Incorrect captcha",
                    "Check the image and try again.",
                    ctx.user,
                ),
            ],
            flags: MessageFlags.Ephemeral,
        });
        return;
    }

    const role = ctx.guild.roles.cache.get(config.roleId);
    if (!role) {
        console.error(
            `[ERROR] Verified role ${config.roleId} not found in ${ctx.guild.name}`,
        );
        await ctx.reply({
            embeds: [
                errorEmbed(
                    "Setup issue",
                    "The verified role is missing. Please contact a moderator.",
                    ctx.user,
                ),
            ],
            flags: MessageFlags.Ephemeral,
        });
        return;
    }

    const member = await ctx.guild.members.fetch(ctx.user.id);
    await member.roles.add(role);
    await ctx.reply({
        embeds: [
            successEmbed(
                "Verified",
                "You now have access to the server. Welcome!",
                ctx.user,
            ),
        ],
        flags: MessageFlags.Ephemeral,
    });
};

const customId = "modal_captcha";

export { customId, invoke };
