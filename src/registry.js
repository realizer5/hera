import { join } from "node:path";
import { Collection } from "discord.js";
import { Glob } from "bun";

const glob = new Glob("*.js");

const isFn = (value) => typeof value === "function";
const warn = (file, reason) => console.warn(`[WARN] ${file}: ${reason}`);

async function* loadModules(directory) {
    for await (const file of glob.scan(directory)) {
        yield [file, await import(join(directory, file))];
    }
}

const loaders = {
    async commands(directory, registry) {
        for await (const [file, module] of loadModules(directory)) {
            if (!isFn(module.create) || !isFn(module.invoke)) {
                warn(file, "missing create() or invoke()");
                continue;
            }
            const data = module.create();
            if (!data?.name) {
                warn(file, "create() must return a named command");
                continue;
            }
            registry.commands.set(data.name, { data, invoke: module.invoke });
        }
    },
    async buttons(directory, registry) {
        for await (const [file, module] of loadModules(directory)) {
            if (typeof module.customId !== "string" || !isFn(module.invoke)) {
                warn(file, "missing customId or invoke()");
                continue;
            }
            registry.buttons.set(module.customId, module.invoke);
        }
    },
    async modals(directory, registry) {
        for await (const [file, module] of loadModules(directory)) {
            if (typeof module.customId !== "string" || !isFn(module.invoke)) {
                warn(file, "missing customId or invoke()");
                continue;
            }
            registry.modals.set(module.customId, module.invoke);
        }
    },
    async selectMenus(directory, registry) {
        for await (const [file, module] of loadModules(directory)) {
            if (typeof module.prefix !== "string" || !isFn(module.invoke)) {
                warn(file, "missing prefix or invoke()");
                continue;
            }
            registry.selectMenus.set(module.prefix, module.invoke);
        }
    },
};

/**
 * Discover feature modules from disk.
 * `sections` lets the deploy script load commands only.
 */
export async function createRegistry(paths, sections = Object.keys(loaders)) {
    const registry = {
        commands: new Collection(),
        buttons: new Collection(),
        modals: new Collection(),
        selectMenus: new Collection(),
    };

    for (const section of sections) {
        const loader = loaders[section];
        if (!loader) {
            throw new Error(`Unknown registry section: ${section}`);
        }
        await loader(paths[section], registry);
    }

    return registry;
}

/** Slash command definitions ready for the Discord REST API. */
export const commandPayloads = (registry) =>
    registry.commands.map((command) => command.data);
