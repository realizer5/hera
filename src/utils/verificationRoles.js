import { PermissionFlagsBits } from "discord.js";
import { roleNames } from "../config/constants.js";
import { guildConfigCollection } from "../services/database.js";

/** guildId -> saved role config, so lookups don't hit Mongo on every verify. */
const configs = new Map();

const configFor = async (guildId) => {
    const cached = configs.get(guildId);
    if (cached) return cached;

    const collection = guildConfigCollection();
    if (!collection) return null;

    try {
        const doc = await collection.findOne(
            { guildId },
            {
                projection: {
                    _id: 0,
                    guildId: 1,
                    verifiedRoleId: 1,
                    unverifiedRoleId: 1,
                },
            },
        );
        if (doc) configs.set(guildId, doc);
        return doc ?? null;
    }
    catch (error) {
        console.error("[roles] DB read failed:", error.message);
        return null;
    }
};

const persistRole = async (guildId, key, roleId) => {
    const config = configs.get(guildId) ?? { guildId };
    config[key] = roleId;
    configs.set(guildId, config);

    const collection = guildConfigCollection();
    if (!collection) return;

    try {
        await collection.updateOne(
            { guildId },
            { $set: { [key]: roleId, updatedAt: new Date() } },
            { upsert: true },
        );
    }
    catch (error) {
        console.error("[roles] DB write failed:", error.message);
    }
};

/** Find a verification role by saved ID, then by name, creating it if allowed. */
async function resolve(guild, type) {
    const name = roleNames[type];
    const key = `${type}RoleId`;

    const config = await configFor(guild.id);
    const savedId = config?.[key];
    if (savedId) {
        const saved = guild.roles.cache.get(savedId);
        if (saved) return saved;
    }

    const byName = guild.roles.cache.find(
        (role) => role.name.toLowerCase() === name.toLowerCase(),
    );
    if (byName) {
        await persistRole(guild.id, key, byName.id);
        return byName;
    }

    const me = guild.members.me;
    if (!me?.permissions.has(PermissionFlagsBits.ManageRoles)) return null;

    try {
        const created = await guild.roles.create({
            name,
            reason: `Hera: created ${name} role`,
        });
        await persistRole(guild.id, key, created.id);
        return created;
    }
    catch (error) {
        console.error(`[roles] could not create "${name}":`, error.message);
        return null;
    }
}

export const verifiedRole = (guild) => resolve(guild, "verified");
export const unverifiedRole = (guild) => resolve(guild, "unverified");
