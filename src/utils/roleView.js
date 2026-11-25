import {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    Collection,
} from "discord.js";
import { createEmbed, EMOJI } from "./embeds.js";

export const ROLE_TOGGLE_PREFIX = "role_toggle:";

const ROW_SIZE = 5;
const MAX_ROLES = 25;

/** Roles Hera can actually assign, most privileged first. */
export const selectableRoles = (guild) => {
    const roles = guild.roles.cache
        .filter(
            (role) =>
                role.name !== "@everyone" && role.editable && !role.managed,
        )
        .sort((a, b) => b.position - a.position);

    if (roles.size <= MAX_ROLES) return roles;
    return new Collection(
        roles.first(MAX_ROLES).map((role) => [role.id, role]),
    );
};

/** Embed + ✅/❌ button grid; reused by the command and the toggle handler. */
export function buildRoleView(ctx, member, requester) {
    const roles = selectableRoles(ctx.guild);
    const embed = createEmbed({
        title: `${EMOJI.role} Manage roles for ${member.user.username}`,
        description:
            "✅ assigned · ❌ not assigned. Click a role to toggle it.",
        thumbnail: member.displayAvatarURL({ size: 128 }),
        requester,
    });

    const rows = [];
    const list = [...roles.values()];
    for (let i = 0; i < list.length; i += ROW_SIZE) {
        rows.push(
            new ActionRowBuilder().addComponents(
                ...list.slice(i, i + ROW_SIZE).map((role) => {
                    const assigned = member.roles.cache.has(role.id);
                    return new ButtonBuilder()
                        .setCustomId(
                            `${ROLE_TOGGLE_PREFIX}${member.id}:${requester.id}:${role.id}`,
                        )
                        .setLabel(
                            `${assigned ? "✅" : "❌"} ${role.name}`.slice(0, 80),
                        )
                        .setStyle(
                            assigned
                                ? ButtonStyle.Success
                                : ButtonStyle.Secondary,
                        );
                }),
            ),
        );
    }

    return { embeds: [embed], components: rows };
}
