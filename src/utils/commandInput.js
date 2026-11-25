import { isSlashCommand } from "./context.js";

/**
 * Normalize the action word: a slash subcommand name, or the first argument of
 * a prefix command (consumed from `args` so handlers see only their values).
 */
export const readSubcommand = (ctx, args = []) =>
    isSlashCommand(ctx)
        ? ctx.options.getSubcommand(false)
        : args.shift()?.toLowerCase();

/** Read the `action` option from a slash command or a prefix command token. */
export const readAction = (ctx, args = []) => {
    if (isSlashCommand(ctx)) return ctx.options.getString("action", false);

    const index = args.findIndex((value) =>
        ["add", "remove", "manage"].includes(value.toLowerCase()),
    );
    if (index === -1) return null;
    const [action] = args.splice(index, 1);
    return action.toLowerCase();
};
