import {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    LabelBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
} from "discord.js";

export const createButton = ({
    customId,
    label,
    style = ButtonStyle.Primary,
}) =>
    new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(customId).setLabel(label).setStyle(style),
    );

export const createTextModal = ({
    modalCustomId,
    title,
    inputCustomId,
    inputStyle = TextInputStyle.Short,
    inputLabel,
    inputPlaceholder,
}) => {
    const input = new TextInputBuilder()
        .setCustomId(inputCustomId)
        .setStyle(inputStyle)
        .setPlaceholder(inputPlaceholder);

    return new ModalBuilder()
        .setCustomId(modalCustomId)
        .setTitle(title)
        .addLabelComponents(
            new LabelBuilder().setLabel(inputLabel).setTextInputComponent(input),
        );
};
