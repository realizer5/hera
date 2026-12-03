import { getGuildConfig } from "../services/guildConfig.js";
import { unverifiedRole } from "../utils/verificationRoles.js";

export async function handleGuildMemberAdd(member) {
    try {
        const config = await getGuildConfig(member.guild.id);
        if (!config.assignUnverifiedOnJoin) return;

        const role = await unverifiedRole(member.guild);
        if (!role?.editable) {
            console.warn(
                `[WARN] Unverified role unavailable in ${member.guild.name}`,
            );
            return;
        }
        await member.roles.add(role, "Hera: unverified on join");
    }
    catch (error) {
        console.error("Error assigning entry role:", error);
    }
}
