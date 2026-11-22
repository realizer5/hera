import { createClient } from "./client.js";
import { loadBotConfig } from "./config/env.js";
import { paths } from "./config/constants.js";
import { createRegistry } from "./registry.js";
import { registerEvents } from "./events/register.js";

const config = loadBotConfig();
const registry = await createRegistry(paths);
const client = createClient();

registerEvents(client, { config, registry });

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

const shutdown = (signal) => {
    console.log(`${signal} received, shutting down...`);
    client.destroy();
    process.exit(0);
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

await client.login(config.token);
