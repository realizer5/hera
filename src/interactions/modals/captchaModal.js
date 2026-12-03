import { MessageFlags } from "discord.js";
import { verifyCaptcha } from "../../services/captcha.js";
import { errorEmbed, successEmbed } from "../../utils/embeds.js";
import { verifiedRole } from "../../utils/verificationRoles.js";

const invoke = async (ctx) => {
    const answer = ctx.fields.getTextInputValue("answer_captcha");
    if (!(await verifyCaptcha(ctx.user.id, answer))) {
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

    const role = await verifiedRole(ctx.guild);
    if (!role || !role.editable) {
        console.error(`[ERROR] Verified role unavailable in ${ctx.guild.name}`);
        await ctx.reply({
            embeds: [
                errorEmbed(
                    "Setup issue",
                    "Verification roles aren't ready. Ask an administrator to run **/setup** and select the existing Verified role.",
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
