import { isSlashCommand } from "./context.js";

/**
 * Normalize the action word: a slash subcommand name, or the first argument of
 * a prefix command (consumed from `args` so handlers see only their values).
 */
export const readSubcommand = (ctx, args = []) =>
    isSlashCommand(ctx)
        ? ctx.options.getSubcommand(false)
        : args.shift()?.toLowerCase();
