const botMember = (ctx) =>
    ctx.guild?.members?.me ??
    ctx.guild?.members?.resolve?.(ctx.client?.user) ??
    null;

/** Check a guild-wide permission before calling the Discord API. */
export const botHas = (ctx, bit) =>
    Boolean(botMember(ctx)?.permissions?.has(bit));

/** Check a permission in a specific channel (overwrites included). */
export const channelHas = (ctx, channel, bit) => {
    const me = botMember(ctx);
    return Boolean(me && channel?.permissionsFor?.(me)?.has(bit));
};
