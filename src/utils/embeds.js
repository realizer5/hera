import { EmbedBuilder } from "discord.js";

/** Consistent visual tokens for every message the bot sends. */
export const COLORS = Object.freeze({
    primary: "#DC143C",
    success: "#2ECC71",
    warning: "#F5A524",
    error: "#E74C3C",
});

export const EMOJI = Object.freeze({
    info: "ℹ️",
    success: "✅",
    warning: "⚠️",
    error: "❌",
    shield: "🛡️",
    role: "🎭",
    users: "👥",
    clock: "🕒",
    image: "🖼️",
    server: "🏠",
    owner: "👑",
    boost: "🚀",
    channel: "💬",
    broom: "🧹",
});

const footerFor = (requester) => ({
    text: requester?.username
        ? `Requested by ${requester.username}`
        : "Hera",
    iconURL:
        typeof requester?.displayAvatarURL === "function"
            ? requester.displayAvatarURL({ dynamic: true, size: 64 })
            : undefined,
});

export const createEmbed = ({
    title,
    requester,
    color = COLORS.primary,
    image,
    thumbnail,
    description = null,
}) => {
    const embed = new EmbedBuilder()
        .setTitle(title)
        .setDescription(description)
        .setColor(color)
        .setFooter(footerFor(requester))
        .setTimestamp();

    if (thumbnail) embed.setThumbnail(thumbnail);
    return image ? embed.setImage(image) : embed;
};

export const createStatusEmbed = ({
    title,
    description,
    tone = "success",
    requester,
}) =>
    new EmbedBuilder()
        .setTitle(`${EMOJI[tone] ?? EMOJI.info} ${title}`)
        .setDescription(description)
        .setColor(COLORS[tone] ?? COLORS.primary)
        .setFooter(footerFor(requester))
        .setTimestamp();

export const successEmbed = (title, description, requester) =>
    createStatusEmbed({ title, description, tone: "success", requester });

export const errorEmbed = (title, description, requester) =>
    createStatusEmbed({ title, description, tone: "error", requester });
