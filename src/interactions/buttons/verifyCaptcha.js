import { createTextModal } from "../../utils/components.js";

const invoke = async (ctx) => {
    const modal = createTextModal({
        modalCustomId: "modal_captcha",
        title: "🛡️ Verify you're human",
        inputCustomId: "answer_captcha",
        inputLabel: "Captcha answer",
        inputPlaceholder: "Type the characters you see",
    });
    await ctx.showModal(modal);
};

const customId = "verify_captcha";

export { customId, invoke };
