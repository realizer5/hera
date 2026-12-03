import { join } from "node:path";
import { GatewayIntentBits } from "discord.js";

export const intents = Object.freeze([
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
]);

const srcDir = import.meta.dir;

export const paths = Object.freeze({
    commands: join(srcDir, "../commands"),
    buttons: join(srcDir, "../interactions/buttons"),
    modals: join(srcDir, "../interactions/modals"),
    selectMenus: join(srcDir, "../interactions/selectMenus"),
});
