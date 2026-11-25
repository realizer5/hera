import { MessageFlags } from "discord.js";
import { createCaptcha } from "../../services/captcha.js";
import { createButton } from "../../utils/components.js";
import { createEmbed, errorEmbed } from "../../utils/embeds.js";

const invoke = async (ctx) => {
    const image = await createCaptcha(ctx.user.id);
    if (!image) {
        await ctx.reply({
            embeds: [
                errorEmbed(
                    "Captcha pending",
                    "A captcha is already active. Wait 2 minutes and try again.",
                    ctx.user,
                ),
            ],
            flags: MessageFlags.Ephemeral,
        });
        return;
    }

    const embed = createEmbed({
        title: "🤖 Are you human?",
        description: "Type the characters shown in the image below.",
        image: "attachment://captcha.png",
    });
    embed.addFields({
        name: "Guide",
        value:
            "• Read the **red** characters from left to right\n" +
            "• Ignore the grey decoys\n" +
            "• Case doesn't matter",
    });
    embed.setFooter({ text: "Expires in 2 minutes" });

    const button = createButton({
        customId: "verify_captcha",
        label: "✍️ Answer",
    });

    await ctx.reply({
        embeds: [embed],
        files: [{ attachment: image, name: "captcha.png" }],
        components: [button],
        flags: MessageFlags.Ephemeral,
    });
};

const customId = "send_captcha";

export { customId, invoke };
