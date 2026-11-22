export async function handleGuildMemberAdd(member, { config }) {
    try {
        const role = member.guild.roles.cache.get(config.unverifiedRoleId);
        if (!role) {
            console.warn(
                `[WARN] Unverified role ${config.unverifiedRoleId} not found in ${member.guild.name}`,
            );
            return;
        }
        await member.roles.add(role);
    }
    catch (error) {
        console.error("Error assigning entry role:", error);
    }
}
