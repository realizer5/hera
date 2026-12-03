import { createClient } from "./client.js";
import { loadBotConfig } from "./config/env.js";
import { paths } from "./config/constants.js";
import { createRegistry } from "./registry.js";
import { registerEvents } from "./events/register.js";
import { closeDatabase, initDatabase } from "./services/database.js";
import { startStatusApi, stopStatusApi } from "./services/statusApi.js";

const config = loadBotConfig();
await initDatabase(config);
const registry = await createRegistry(paths);
const client = createClient();

registerEvents(client, { config, registry });
startStatusApi(client, config);

console.log(
    `Loaded ${registry.commands.size} commands, ${registry.buttons.size} buttons, ` +
        `${registry.modals.size} modals, ${registry.selectMenus.size} select menus`,
);

process.on("unhandledRejection", (error) => {
    console.error("Unhandled promise rejection:", error);
});

process.on("uncaughtException", (error) => {
    console.error("Uncaught exception:", error);
    process.exit(1);
});

const shutdown = async (signal) => {
    console.log(`${signal} received, shutting down...`);
    stopStatusApi();
    client.destroy();
    await closeDatabase();
    process.exit(0);
};

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

await client.login(config.token);
