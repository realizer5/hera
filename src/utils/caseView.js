import { COLORS, createEmbed, EMOJI } from "./embeds.js";

const ACTIONS = Object.freeze({
    warn: { label: "Warning", emoji: "⚠️" },
    timeout: { label: "Timeout", emoji: "🕒" },
    kick: { label: "Kick", emoji: "👢" },
    ban: { label: "Ban", emoji: "🔨" },
    reason: { label: "Reason edited", emoji: "✏️" },
});

const meta = (action) =>
    ACTIONS[action] ?? { label: String(action ?? "Case"), emoji: EMOJI.info };

const stamp = (value) => {
    if (!value) return "—";
    const time = value instanceof Date ? value.getTime() : Date.parse(value);
    return Number.isNaN(time) ? "—" : `<t:${Math.floor(time / 1000)}:R>`;
};

const short = (value, max) => {
    const text = String(value ?? "").replaceAll("\n", " ");
    return text.length > max ? `${text.slice(0, max - 1)}…` : text;
};

export const auditEmbed = (doc) => {
    const { label, emoji } = meta(doc.action);
    const embed = createEmbed({
        title: `${emoji} Case #${doc.caseId} · ${label}`,
        description:
            `**User:** <@${doc.userId}>\n` +
            `**Moderator:** <@${doc.moderatorId}>\n` +
            `**Reason:** ${short(doc.reason, 800)}`,
        color: COLORS.primary,
    });

    if (doc.durationMinutes) {
        embed.addFields({
            name: "Duration",
            value: `${doc.durationMinutes} min`,
            inline: true,
        });
    }
    if (doc.expiresAt) {
        embed.addFields({
            name: "Expires",
            value: stamp(doc.expiresAt),
            inline: true,
        });
    }
    if (doc.deleteMessageSeconds) {
        embed.addFields({
            name: "Deleted messages",
            value: `${Math.round(doc.deleteMessageSeconds / 3600)}h`,
            inline: true,
        });
    }
    return embed;
};

export const caseListEmbed = (docs, requester, filterUserId = null) => {
    const lines = docs.map((doc) => {
        const { label, emoji } = meta(doc.action);
        return (
            `\`#${doc.caseId}\` ${emoji} **${label}** · <@${doc.userId}> · ` +
            `${stamp(doc.createdAt)} — ${short(doc.reason, 70)}`
        );
    });

    const title = filterUserId ? `Cases · <@${filterUserId}>` : "Recent cases";
    return createEmbed({
        title: `${EMOJI.info} ${title}`,
        description: lines.join("\n"),
        requester,
    });
};
