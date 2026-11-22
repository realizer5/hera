/**
 * Environment configuration.
 *
 * Env vars are read in exactly one place; the rest of the app receives plain
 * config objects. This keeps modules testable and fails fast on bad setup.
 */

const read = (name, fallback) => process.env[name] ?? fallback;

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
        ownerIds: new Set([required("OWNER_ID"), required("OWNER_GF_ID")]),
        roleId: required("ROLE_ID"),
        unverifiedRoleId: required("UNVERIFIED_ROLE_ID"),
        prefix: read("PREFIX", "."),
    });

/** Only the credentials needed to register slash commands. */
export const loadDeployConfig = credentials;
