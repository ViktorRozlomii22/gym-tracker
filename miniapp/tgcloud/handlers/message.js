import { api } from 'sdk';
export default async function (message) {
  if (message.chat.type !== 'private' || !message.text?.startsWith('/start')) return;
  await api.sendMessage({
    chat_id: message.chat.id,
    text: 'Вітаю в NextSet UA! Натисни «Відкрити» у профілі бота, щоб вести щоденник тренувань.'
  });
}
