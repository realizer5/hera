import { PermissionFlagsBits } from "discord.js";

const { SendMessages } = PermissionFlagsBits;

/** channelId -> previous @everyone SendMessages state (true/false/null). */
const snapshots = new Map();

const everyoneOf = (channel) => channel.guild.roles.everyone;

const previousState = (channel) => {
    const overwrite = channel.permissionOverwrites.cache.get(everyoneOf(channel).id);
    if (overwrite?.deny.has(SendMessages)) return false;
    if (overwrite?.allow.has(SendMessages)) return true;
    return null;
};

export async function lockChannel(channel, reason) {
    const before = previousState(channel);
    await channel.permissionOverwrites.edit(
        everyoneOf(channel),
        { SendMessages: false },
        { reason },
    );
    snapshots.set(channel.id, before);
    return before;
}

export async function unlockChannel(channel, reason) {
    const before = snapshots.get(channel.id) ?? null;
    await channel.permissionOverwrites.edit(
        everyoneOf(channel),
        { SendMessages: before },
        { reason },
    );
    snapshots.delete(channel.id);
    return before;
}
