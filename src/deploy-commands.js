import { REST, Routes } from "discord.js";
import { loadDeployConfig } from "./config/env.js";
import { paths } from "./config/constants.js";
import { createRegistry, commandPayloads } from "./registry.js";

const config = loadDeployConfig();
const registry = await createRegistry(paths, ["commands"]);
const rest = new REST().setToken(config.token);

try {
    console.log(`Registering ${registry.commands.size} slash commands...`);
    await rest.put(Routes.applicationCommands(config.applicationId), {
        body: commandPayloads(registry),
    });
    console.log("Slash commands registered.");
}
catch (error) {
    console.error("Failed to register slash commands:", error);
    process.exitCode = 1;
}
