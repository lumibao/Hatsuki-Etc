import { all } from "@/lib/db";
import type { MessageRow } from "@/lib/types";
import { MessagesClient } from "@/components/admin/messages-client";

export const dynamic = "force-dynamic";

export default async function MessagesPage() {
  const messages = all<MessageRow>("SELECT * FROM messages ORDER BY created_at DESC LIMIT 200");
  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Customer messages</h1>
          <p className="admin-page-sub">
            {messages.filter((message) => !message.read_at).length} unread of {messages.length} messages
          </p>
        </div>
      </div>
      <MessagesClient messages={messages} />
    </>
  );
}
