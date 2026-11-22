import { Events } from "discord.js";
import { handleReady } from "../handlers/ready.js";
import { handleInteraction } from "../handlers/interaction.js";
import { handleMessage } from "../handlers/message.js";
import { handleGuildMemberAdd } from "../handlers/guildMemberAdd.js";

export function registerEvents(client, dependencies) {
    client.once(Events.ClientReady, () => handleReady(client));
    client.on(Events.InteractionCreate, (ctx) =>
        void handleInteraction(ctx, dependencies),
    );
    client.on(Events.MessageCreate, (ctx) =>
        void handleMessage(ctx, dependencies),
    );
    client.on(Events.GuildMemberAdd, (member) =>
        void handleGuildMemberAdd(member, dependencies),
    );
}
