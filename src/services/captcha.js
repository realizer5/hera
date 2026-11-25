import { join } from "node:path";
import { createCanvas, registerFont } from "canvas";
import { captchaCollection } from "./database.js";

const WIDTH = 320;
const HEIGHT = 120;
const CODE_LENGTH = 5;
const TTL_MS = 2 * 60 * 1000;
const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

registerFont(join(import.meta.dir, "../../fonts/JetBrainsMono-Regular.ttf"), {
    family: "JetBrainsMono",
});

// One canvas for the process: drawing is synchronous, so calls never overlap.
const canvas = createCanvas(WIDTH, HEIGHT);
const ctx = canvas.getContext("2d");

const randomCode = () => {
    let code = "";
    for (let i = 0; i < CODE_LENGTH; i += 1) {
        code += CHARS[(Math.random() * CHARS.length) | 0];
    }
    return code;
};

const hashAnswer = (value) =>
    new Bun.CryptoHasher("sha256")
        .update(value.trim().toUpperCase())
        .digest("hex");

const drawCaptcha = (code, decoys) => {
    ctx.fillStyle = "#1e1f22";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.fillStyle = "#4f4f55";
    ctx.font = "40px JetBrainsMono";
    for (let i = 0; i < decoys.length; i++) {
        const y = Math.random() * 80 + 40;
        ctx.fillText(decoys[i], i * 50 + 50, y);
    }

    ctx.fillStyle = "#DC143C";
    ctx.strokeStyle = "#DC143C";
    ctx.lineWidth = 5;
    ctx.font = "bold 48px JetBrainsMono";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.beginPath();
    ctx.moveTo(0, HEIGHT / 2);
    for (let i = 0; i < code.length; i++) {
        const y = Math.random() * 60 + 40;
        ctx.fillText(code[i], i * 50 + 50, y);
        ctx.lineTo(i * 50 + 50, y);
    }
    ctx.lineTo(WIDTH, HEIGHT / 2);
    ctx.stroke();

    return canvas.toBuffer("image/png");
};

/** Memory holds the newest challenge and keeps verification working without Mongo. */
const pending = new Map();
let cleanupTimer;

const stopCleanup = () => {
    if (!cleanupTimer) return;
    clearInterval(cleanupTimer);
    cleanupTimer = undefined;
};

const startCleanup = () => {
    if (cleanupTimer) return;
    cleanupTimer = setInterval(() => {
        if (pending.size === 0) {
            stopCleanup();
            return;
        }
        const now = Date.now();
        for (const [userId, entry] of pending) {
            if (now > entry.expires) pending.delete(userId);
        }
    }, TTL_MS);
    cleanupTimer.unref?.();
};

const findDbEntry = async (userId, now) => {
    const collection = captchaCollection();
    if (!collection) return null;
    try {
        return await collection.findOne({ userId, expiresAt: { $gt: now } });
    }
    catch (error) {
        console.error("[captcha] DB read failed:", error.message);
        return null;
    }
};

/** Return a PNG buffer, or false when a captcha is already pending. */
export const createCaptcha = async (userId) => {
    const now = new Date();
    const local = pending.get(userId);
    if (local && local.expires > now.getTime()) return false;
    if (await findDbEntry(userId, now)) return false;

    const code = randomCode();
    const image = drawCaptcha(code, randomCode().toLowerCase());
    const answerHash = hashAnswer(code);
    const expires = Date.now() + TTL_MS;

    pending.set(userId, { hash: answerHash, expires });
    startCleanup();

    const collection = captchaCollection();
    if (collection) {
        try {
            await collection.replaceOne(
                { userId },
                {
                    userId,
                    answerHash,
                    createdAt: now,
                    expiresAt: new Date(expires),
                },
                { upsert: true },
            );
        }
        catch (error) {
            console.error(
                "[captcha] DB write failed, using memory only:",
                error.message,
            );
        }
    }

    return image;
};

/**
 * Case-insensitive, single-use validation.
 *
 * With Mongo connected this is one atomic round trip: findOneAndDelete only
 * removes the document when the hash matches, so a wrong answer cannot burn
 * the challenge. Memory remains the fallback when Mongo is unavailable.
 */
export const verifyCaptcha = async (userId, input) => {
    const now = new Date();
    const hash = hashAnswer(input);
    const local = pending.get(userId);
    if (local && local.expires <= now.getTime()) pending.delete(userId);

    const collection = captchaCollection();
    if (collection) {
        try {
            const consumed = await collection.findOneAndDelete({
                userId,
                answerHash: hash,
                expiresAt: { $gt: now },
            });
            if (consumed) {
                pending.delete(userId);
                return true;
            }
        }
        catch (error) {
            console.error("[captcha] DB consume failed:", error.message);
        }
    }

    const active = pending.get(userId);
    const valid = Boolean(
        active && active.expires > now.getTime() && active.hash === hash,
    );
    if (valid) pending.delete(userId);
    return valid;
};
