import { unverifiedRole } from "../utils/verificationRoles.js";

export async function handleGuildMemberAdd(member) {
    try {
        const role = await unverifiedRole(member.guild);
        if (!role) {
            console.warn(
                `[WARN] Could not find/create the Unverified role in ${member.guild.name}`,
            );
            return;
        }
        await member.roles.add(role);
    }
    catch (error) {
        console.error("Error assigning entry role:", error);
    }
}
