import {
    caseCollection,
    caseCounterCollection,
} from "./database.js";

const stores = () => {
    const cases = caseCollection();
    const counters = caseCounterCollection();
    if (!cases || !counters) {
        throw new Error("Case database unavailable");
    }
    return { cases, counters };
};

/** Create a sequential, per-guild moderation case. */
export async function createCase({
    guildId,
    userId,
    moderatorId,
    action,
    reason,
    durationMinutes = null,
    expiresAt = null,
    deleteMessageSeconds = null,
}) {
    const { cases, counters } = stores();
    const counter = await counters.findOneAndUpdate(
        { guildId },
        { $inc: { value: 1 }, $set: { updatedAt: new Date() } },
        { upsert: true, returnDocument: "after" },
    );

    const doc = {
        guildId,
        caseId: Number(counter?.value ?? 1),
        userId,
        moderatorId,
        action,
        reason: reason || "No reason provided",
        durationMinutes,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        deleteMessageSeconds,
        createdAt: new Date(),
        updatedAt: new Date(),
    };
    await cases.insertOne(doc);
    return doc;
}

export async function findCase(guildId, caseId) {
    const { cases } = stores();
    return cases.findOne(
        { guildId, caseId },
        { projection: { _id: 0 } },
    );
}

export async function listCases(guildId, userId = null, limit = 10) {
    const { cases } = stores();
    const filter = { guildId };
    if (userId) filter.userId = userId;

    return cases
        .find(filter)
        .sort({ caseId: -1 })
        .limit(Math.min(Math.max(limit, 1), 25))
        .project({ _id: 0 })
        .toArray();
}

export async function updateCaseReason(guildId, caseId, reason, moderatorId) {
    const { cases } = stores();
    return cases.findOneAndUpdate(
        { guildId, caseId },
        {
            $set: {
                reason: reason || "No reason provided",
                reasonEditedBy: moderatorId,
                updatedAt: new Date(),
            },
        },
        { projection: { _id: 0 }, returnDocument: "after" },
    );
}
