import {
    ChannelType,
    PermissionFlagsBits,
    SlashCommandBuilder,
} from "discord.js";
import { isSlashCommand } from "../utils/context.js";
import { errorEmbed, successEmbed } from "../utils/embeds.js";
import { botHas, channelHas } from "../utils/permissions.js";
import { replyPrivate } from "../utils/responses.js";

export const requiredPermission = PermissionFlagsBits.ManageChannels;

const TYPES = Object.freeze({
    text: ChannelType.GuildText,
    voice: ChannelType.GuildVoice,
    category: ChannelType.GuildCategory,
});

const LABELS = Object.freeze({
    [ChannelType.GuildText]: "Text channel",
    [ChannelType.GuildVoice]: "Voice channel",
    [ChannelType.GuildCategory]: "Category",
});

const MAX_BITRATE_KBPS = Object.freeze([64, 128, 256, 384]);
const usage =
    "Use /channel <text|voice|category> <name>. Voice options: " +
    "user_limit, bitrate (kbps). Prefix: `.channel voice name [category] [limit] [bitrate]`.";

const fail = (ctx, requester, title, description) =>
    replyPrivate(ctx, {
        embeds: [errorEmbed(title, description, requester)],
    });

const isId = (value) => /^\d{17,20}$/.test(value ?? "");

const prefixCategory = (ctx, token) => {
    if (!token) return null;
    if (ctx.mentions?.channels?.first()?.type === ChannelType.GuildCategory) {
        return ctx.mentions.channels.first();
    }

    const cache = ctx.guild?.channels?.cache;
    const byId = isId(token) ? cache?.get(token) : null;
    if (byId?.type === ChannelType.GuildCategory) return byId;

    const byName = [...(cache?.values() ?? [])].find(
        (channel) =>
            channel.type === ChannelType.GuildCategory &&
            channel.name.toLowerCase() === token.toLowerCase(),
    );
    return byName ?? null;
};

const invoke = async (ctx, requester, args = []) => {
    if (!ctx.guild) {
        return fail(ctx, requester, "Server only", "Run this command in a server.");
    }
    if (!botHas(ctx, PermissionFlagsBits.ManageChannels)) {
        return fail(
            ctx,
            requester,
            "Missing bot permission",
            "I need **Manage Channels** to create channels.",
        );
    }

    const slash = isSlashCommand(ctx);
    const type = slash
        ? ctx.options.getString("type")
        : args.shift()?.toLowerCase();
    const channelType = TYPES[type];
    if (!channelType) {
        return fail(ctx, requester, "Unknown type", usage);
    }

    const name = slash ? ctx.options.getString("name") : args.shift();
    if (!name || name.length > 100) {
        return fail(
            ctx,
            requester,
            "Invalid name",
            "Channel names must be 1-100 characters.",
        );
    }

    let category = slash
        ? ctx.options.getChannel("category")
        : prefixCategory(ctx, args[0]);
    if (category && !slash) args.shift();
    if (category && category.type !== ChannelType.GuildCategory) {
        category = null;
    }
    if (category && !channelHas(ctx, category, PermissionFlagsBits.ManageChannels)) {
        return fail(
            ctx,
            requester,
            "Category locked",
            "I need **Manage Channels** inside that category.",
        );
    }

    const userLimit = slash
        ? ctx.options.getInteger("user_limit") ?? null
        : Number(args[0] ?? NaN);
    const bitrateKbps = slash
        ? ctx.options.getInteger("bitrate") ?? null
        : Number(args[1] ?? NaN);
    const maxKbps = MAX_BITRATE_KBPS[ctx.guild.premiumTier ?? 0] ?? 64;

    if (
        userLimit !== null &&
        (!Number.isInteger(userLimit) || userLimit < 0 || userLimit > 99)
    ) {
        return fail(
            ctx,
            requester,
            "Invalid user limit",
            "Use a number from **0** (unlimited) to **99**.",
        );
    }
    if (
        bitrateKbps !== null &&
        (!Number.isInteger(bitrateKbps) || bitrateKbps < 8 || bitrateKbps > maxKbps)
    ) {
        return fail(
            ctx,
            requester,
            "Invalid bitrate",
            `This server allows **8-${maxKbps} kbps** voice bitrate.`,
        );
    }

    const options = {
        name,
        type: channelType,
        reason: "Hera: channel creation",
    };
    if (category && channelType !== ChannelType.GuildCategory) {
        options.parent = category.id;
    }
    if (channelType === ChannelType.GuildVoice) {
        if (userLimit !== null) options.userLimit = userLimit;
        if (bitrateKbps !== null) options.bitrate = bitrateKbps * 1000;
    }

    try {
        const created = await ctx.guild.channels.create(options);
        const details = [
            `**Type:** ${LABELS[channelType]}`,
            category && channelType !== ChannelType.GuildCategory
                ? `**Category:** ${category.name}`
                : null,
            channelType === ChannelType.GuildVoice && userLimit !== null
                ? `**User limit:** ${userLimit || "unlimited"}`
                : null,
            channelType === ChannelType.GuildVoice && bitrateKbps !== null
                ? `**Bitrate:** ${bitrateKbps} kbps`
                : null,
        ]
            .filter(Boolean)
            .join("\n");

        return replyPrivate(ctx, {
            embeds: [
                successEmbed(
                    "Channel created",
                    `${created} created.\n${details}`,
                    requester,
                ),
            ],
        });
    }
    catch (error) {
        console.error("[command /channel] failed:", error);
        return fail(
            ctx,
            requester,
            "Channel not created",
            "Discord rejected the setup. Check my permissions and channel limits.",
        );
    }
};

const create = () =>
    new SlashCommandBuilder()
        .setName("channel")
        .setDescription("Create a text, voice, or category channel")
        .addStringOption((option) =>
            option
                .setName("type")
                .setDescription("Channel type")
                .setRequired(true)
                .addChoices(
                    { name: "Text", value: "text" },
                    { name: "Voice", value: "voice" },
                    { name: "Category", value: "category" },
                ),
        )
        .addStringOption((option) =>
            option
                .setName("name")
                .setDescription("Channel name")
                .setRequired(true)
                .setMaxLength(100),
        )
        .addChannelOption((option) =>
            option
                .setName("category")
                .setDescription("Parent category (text and voice only)")
                .setRequired(false)
                .addChannelTypes(ChannelType.GuildCategory),
        )
        .addIntegerOption((option) =>
            option
                .setName("user_limit")
                .setDescription("Voice user limit, 0 = unlimited")
                .setMinValue(0)
                .setMaxValue(99)
                .setRequired(false),
        )
        .addIntegerOption((option) =>
            option
                .setName("bitrate")
                .setDescription("Voice bitrate in kbps")
                .setMinValue(8)
                .setMaxValue(384)
                .setRequired(false),
        )
        .toJSON();

export { create, invoke };
