/**
 * Environment configuration.
 *
 * Env vars are read in exactly one place; the rest of the app receives plain
 * config objects. This keeps modules testable and fails fast on bad setup.
 */

const read = (name, fallback) => Bun.env[name] ?? fallback;

const required = (name) => {
    const value = read(name);
    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }
    return value;
};

const credentials = () =>
    Object.freeze({
        token: required("TOKEN"),
        applicationId: required("APPLICATION_ID"),
    });

/** Railway injects PORT; a local run falls back to 3000. */
const apiPort = () => {
    const value = Number(read("PORT", "3000"));
    return Number.isInteger(value) && value >= 1 && value <= 65535
        ? value
        : 3000;
};

/** Comma-separated browser origins allowed to read the status API. */
const allowedOrigins = () =>
    String(read("ALLOWED_ORIGINS", ""))
        .split(",")
        .map((value) => value.trim().replace(/\/+$/, ""))
        .filter(Boolean);

/** Full configuration needed by the running bot. */
export const loadBotConfig = () =>
    Object.freeze({
        ...credentials(),
        prefix: read("PREFIX", "."),
        port: apiPort(),
        allowedOrigins: allowedOrigins(),
        statusApiToken: read("STATUS_API_TOKEN") || null,
        mongoUrl: read("MONGODB_URI") ?? null,
        mongoDbName: read("MONGO_DB_NAME") ?? "hera",
    });

/** Only the credentials needed to register slash commands. */
export const loadDeployConfig = credentials;
