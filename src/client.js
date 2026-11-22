import { Client } from "discord.js";
import { intents } from "./config/constants.js";

/** Build a Discord client. Dependencies are injected by the entry point. */
export const createClient = () => new Client({ intents });
