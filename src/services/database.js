import mongodb from "mongodb";

const { MongoClient } = mongodb;

let client = null;
let db = null;
let connected = false;

export const isDatabaseReady = () => connected && Boolean(db);

const ensureIndex = async (collection, keys, options = {}) => {
    try {
        await collection.createIndex(keys, options);
    }
    catch (error) {
        console.warn(
            `[db] index on ${Object.keys(keys).join("+")} could not be created:`,
            error.message,
        );
    }
};

/** Connect once at startup. Failures are logged and never stop the bot. */
export async function initDatabase(config) {
    if (!config.mongoUrl) {
        console.log(
            "[db] MONGODB_URI not set — captcha and guild config use local fallbacks",
        );
        return false;
    }

    try {
        client = new MongoClient(config.mongoUrl, {
            serverSelectionTimeoutMS: 3000,
            maxPoolSize: 5,
        });
        await client.connect();
        db = client.db(config.mongoDbName || "hera");

        await ensureIndex(
            db.collection("captchas"),
            { expiresAt: 1 },
            { expireAfterSeconds: 0 },
        );
        await ensureIndex(
            db.collection("captchas"),
            { userId: 1 },
            { unique: true },
        );
        await ensureIndex(
            db.collection("guild_config"),
            { guildId: 1 },
            { unique: true },
        );
        await ensureIndex(
            db.collection("case_counters"),
            { guildId: 1 },
            { unique: true },
        );
        await ensureIndex(
            db.collection("cases"),
            { guildId: 1, caseId: 1 },
            { unique: true },
        );
        await ensureIndex(
            db.collection("cases"),
            { guildId: 1, userId: 1, createdAt: -1 },
        );

        connected = true;
        console.log(`[db] connected to ${config.mongoDbName || "hera"}`);
        return true;
    }
    catch (error) {
        console.error(
            "[db] connection failed — captcha and guild config use local fallbacks:",
            error.message,
        );
        await closeDatabase();
        return false;
    }
}

/** Returns the captcha collection, or null when Mongo is unavailable. */
export const captchaCollection = () =>
    connected ? db.collection("captchas") : null;

/** Returns the per-server role config collection, or null when unavailable. */
export const guildConfigCollection = () =>
    connected ? db.collection("guild_config") : null;

/** Returns the moderation case collection, or null when unavailable. */
export const caseCollection = () =>
    connected ? db.collection("cases") : null;

/** Returns the per-server case ID counter, or null when unavailable. */
export const caseCounterCollection = () =>
    connected ? db.collection("case_counters") : null;

export async function closeDatabase() {
    connected = false;
    db = null;
    if (!client) return;
    const closing = client;
    client = null;
    await closing.close().catch(() => undefined);
}
