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

/** Full configuration needed by the running bot. */
export const loadBotConfig = () =>
    Object.freeze({
        ...credentials(),
        prefix: read("PREFIX", "."),
        mongoUrl: read("MONGODB_URI") ?? null,
        mongoDbName: read("MONGO_DB_NAME") ?? "hera",
    });

/** Only the credentials needed to register slash commands. */
export const loadDeployConfig = credentials;
