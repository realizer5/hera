import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import { createButton } from "../utils/components.js";
import { createEmbed, EMOJI } from "../utils/embeds.js";

export const requiredPermission = PermissionFlagsBits.ManageGuild;

const invoke = async (ctx, requester) => {
    const embed = createEmbed({
        title: `${EMOJI.shield} Verification Required`,
        description:
            "Verify yourself to unlock the rest of this server.\nIt only takes a few seconds.",
        requester,
    });
    embed.addFields({
        name: "How it works",
        value:
            "1. Press **Verify** below\n" +
            "2. Read the characters in the image\n" +
            "3. Type them in and submit",
    });

    const button = createButton({
        customId: "send_captcha",
        label: `${EMOJI.shield} Verify`,
    });
    await ctx.reply({ embeds: [embed], components: [button] });
};

const create = () =>
    new SlashCommandBuilder()
        .setName("verify")
        .setDescription("Set channel to Verification")
        .toJSON();

export { create, invoke };
