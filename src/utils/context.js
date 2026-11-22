/**
 * Chat-input interactions expose isChatInputCommand(); legacy Message objects
 * do not. Use this guard anywhere a module handles both command styles.
 */
export const isSlashCommand = (ctx) =>
    typeof ctx.isChatInputCommand === "function" && ctx.isChatInputCommand();

/** The acting user, available as `user` on interactions and `author` on messages. */
export const actorId = (ctx) => ctx.user?.id ?? ctx.author.id;
