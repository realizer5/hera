import { getGuildConfig } from "../services/guildConfig.js";

/** Roles come only from /setup; Hera never creates or guesses them. */
const configuredRole = async (guild, key) => {
    const config = await getGuildConfig(guild?.id);
    const roleId = config?.[key];
    if (!roleId) return null;

    const cached = guild?.roles?.cache?.get(roleId);
    if (cached) return cached;
    if (!guild?.roles?.fetch) return null;

    return guild.roles.fetch(roleId).catch(() => null);
};

export const verifiedRole = (guild) => configuredRole(guild, "verifiedRoleId");
export const unverifiedRole = (guild) =>
    configuredRole(guild, "unverifiedRoleId");
