import { join } from "node:path";
import { createCanvas, registerFont } from "canvas";

const WIDTH = 320;
const HEIGHT = 120;
const CODE_LENGTH = 5;
const TTL_MS = 2 * 60 * 1000;
const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

registerFont(join(import.meta.dir, "../../fonts/JetBrainsMono-Regular.ttf"), {
    family: "JetBrainsMono",
});

const randomCode = () =>
    Array.from(
        { length: CODE_LENGTH },
        () => CHARS[Math.floor(Math.random() * CHARS.length)],
    ).join("");

const drawCaptcha = (code, decoys) => {
    const canvas = createCanvas(WIDTH, HEIGHT);
    const ctx = canvas.getContext("2d");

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

/** Return a PNG buffer, or false when a captcha is already pending. */
export const createCaptcha = (userId) => {
    if (pending.has(userId)) return false;

    const code = randomCode();
    const image = drawCaptcha(code, randomCode().toLowerCase());

    pending.set(userId, { value: code, expires: Date.now() + TTL_MS });
    startCleanup();

    return image;
};

/** Case-insensitive, single-use validation. */
export const verifyCaptcha = (userId, input) => {
    const entry = pending.get(userId);
    if (!entry) return false;
    if (Date.now() > entry.expires) {
        pending.delete(userId);
        return false;
    }

    const valid = entry.value === input.trim().toUpperCase();
    if (valid) pending.delete(userId);
    return valid;
};
