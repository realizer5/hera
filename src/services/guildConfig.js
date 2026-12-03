import { guildConfigCollection } from "./database.js";

export const DEFAULT_GUILD_CONFIG = Object.freeze({
    verifiedRoleId: null,
    unverifiedRoleId: null,
    assignUnverifiedOnJoin: false,
    auditLogChannelId: null,
});

/** guildId -> config, so verification doesn't hit Mongo every time. */
const cache = new Map();

export const clearGuildConfigCache = (guildId) => cache.delete(guildId);

export async function getGuildConfig(guildId) {
    if (!guildId) return { ...DEFAULT_GUILD_CONFIG };
    if (cache.has(guildId)) return cache.get(guildId);

    const collection = guildConfigCollection();
    if (!collection) return { ...DEFAULT_GUILD_CONFIG };

    try {
        const doc = await collection.findOne(
            { guildId },
            { projection: { _id: 0, guildId: 0 } },
        );
        const config = { ...DEFAULT_GUILD_CONFIG, ...(doc ?? {}) };
        cache.set(guildId, config);
        return config;
    }
    catch (error) {
        console.error("[guild config] read failed:", error.message);
        return { ...DEFAULT_GUILD_CONFIG };
    }
}

export async function saveGuildConfig(guildId, patch) {
    const current = cache.get(guildId) ?? (await getGuildConfig(guildId));
    const next = { ...current, ...patch };
    cache.set(guildId, next);

    const collection = guildConfigCollection();
    if (!collection) return next;

    try {
        await collection.updateOne(
            { guildId },
            { $set: { ...patch, updatedAt: new Date() } },
            { upsert: true },
        );
    }
    catch (error) {
        console.error("[guild config] write failed:", error.message);
    }
    return next;
}
