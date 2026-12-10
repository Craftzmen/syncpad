export type ChatListItem = {
  id: string;
  title: string;
  updatedAt: string | Date;
};

export type ChatHistoryGroup = {
  label: string;
  chats: ChatListItem[];
};

export function groupChatsByDate(chats: ChatListItem[]): ChatHistoryGroup[] {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);
  const startOfWeek = new Date(startOfToday);
  startOfWeek.setDate(startOfWeek.getDate() - 7);
  const startOfMonth = new Date(startOfToday);
  startOfMonth.setDate(startOfMonth.getDate() - 30);

  const buckets: Record<string, ChatListItem[]> = {
    Today: [],
    Yesterday: [],
    "Previous 7 days": [],
    "Previous 30 days": [],
    Older: [],
  };

  for (const chat of chats) {
    const updated = new Date(chat.updatedAt);
    if (updated >= startOfToday) buckets.Today.push(chat);
    else if (updated >= startOfYesterday) buckets.Yesterday.push(chat);
    else if (updated >= startOfWeek) buckets["Previous 7 days"].push(chat);
    else if (updated >= startOfMonth) buckets["Previous 30 days"].push(chat);
    else buckets.Older.push(chat);
  }

  return Object.entries(buckets)
    .filter(([, items]) => items.length > 0)
    .map(([label, items]) => ({ label, chats: items }));
}