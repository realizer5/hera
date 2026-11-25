import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";
import { createEmbed, EMOJI } from "./embeds.js";

export const AV_PREFIX = "av_view:";

const sources = (ctx, user, member) => [
    {
        key: "avatar",
        label: "Avatar",
        url: user.displayAvatarURL({ size: 512 }),
    },
    {
        key: "banner",
        label: "Banner",
        url: user.bannerURL?.({ size: 512 }) ?? null,
    },
    {
        key: "server",
        label: "Server pic",
        url: member?.avatarURL({ size: 512 }) ?? null,
    },
    {
        key: "icon",
        label: "Server icon",
        url: ctx.guild?.iconURL({ size: 512 }) ?? null,
    },
];

/** One embed + one button row; reusable by the command and the button handler. */
export function buildAvatarView(ctx, user, member, requester, selected = "avatar") {
    const options = sources(ctx, user, member);
    const active = options.find((option) => option.key === selected) ?? options[0];

    const embed = createEmbed({
        title: `${EMOJI.image} ${user.username}`,
        description: `**${active.label}** for **${user.username}**`,
        image: active.url ?? options[0].url,
        requester,
    });

    const row = new ActionRowBuilder().addComponents(
        ...options.map((option) =>
            new ButtonBuilder()
                .setCustomId(
                    `${AV_PREFIX}${option.key}:${user.id}:${requester.id}`,
                )
                .setLabel(option.label)
                .setStyle(
                    option.key === active.key
                        ? ButtonStyle.Primary
                        : ButtonStyle.Secondary,
                )
                .setDisabled(!option.url),
        ),
    );

    return { embeds: [embed], components: [row] };
}
