// AI Assistant ka page: left mein purani chats, beech mein chat, neeche sawal ka box, upar aaj ki limit.
// Asli kaam useChat hook karta hai. Server ka rule: 2000 characters, roz ki limit (poori ho to box band).

import { useEffect, useRef, useState } from 'react';
import { History, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useDeleteConversationMutation, useGetAiUsageQuery, useGetConversationsQuery } from '../../../api/aiApi.js';
import { getErrorMessage } from '../../../api/helpers.js';
import PageHeader from '../../../components/common/PageHeader.jsx';
import Button from '../../../components/ui/Button.jsx';
import ConfirmDialog from '../../../components/ui/ConfirmDialog.jsx';
import EmptyState from '../../../components/ui/EmptyState.jsx';
import Spinner from '../../../components/ui/Spinner.jsx';
import { cn } from '../../../lib/cn.js';
import ChatInput from '../components/ChatInput.jsx';
import ConversationList from '../components/ConversationList.jsx';
import MessageBubble from '../components/MessageBubble.jsx';
import UsageBadge, { isLimitReached } from '../components/UsageBadge.jsx';
import { useChat } from '../hooks/useChat.js';

const SUGGESTIONS = [
  'Which products are low on stock?',
  'How much did we sell this month?',
  'Who are our top customers this month?',
  'What do our uploaded documents say about returns?',
];

export default function AssistantPage() {
  const chat = useChat();
  const { data: usage } = useGetAiUsageQuery();
  const { data: conversations, isLoading: loadingList } = useGetConversationsQuery({ page: 1, limit: 30 });
  const [deleteConversation, { isLoading: isDeleting }] = useDeleteConversationMutation();

  const [showList, setShowList] = useState(false); // chhoti screen par chats ki list
  const [toDelete, setToDelete] = useState(null);
  const bottomRef = useRef(null);

  const limitReached = isLimitReached(usage);

  // Naya message ya jawab aaye to neeche tak scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [chat.messages.length, chat.pendingText]);

  const confirmDelete = async () => {
    try {
      await deleteConversation(toDelete.id).unwrap();
      if (toDelete.id === chat.conversationId) chat.startNewChat();
      toast.success('Chat deleted');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setToDelete(null);
    }
  };

  const empty = chat.messages.length === 0 && chat.pendingText === null;

  return (
    <>
      <PageHeader
        title="AI Assistant"
        description="Ask about your sales, stock, purchases, customers and uploaded documents."
        actions={<UsageBadge usage={usage} />}
      />

      <div className="flex h-[calc(100vh-15rem)] min-h-[28rem] flex-col gap-4 lg:flex-row">
        <aside
          className={cn(
            'max-h-48 shrink-0 rounded-xl border border-slate-200 bg-white lg:block lg:max-h-none lg:w-64',
            showList ? 'block' : 'hidden',
          )}
        >
          <ConversationList
            items={conversations?.items ?? []}
            loading={loadingList}
            activeId={chat.conversationId}
            disabled={chat.isSending}
            onSelect={(id) => {
              chat.openConversation(id);
              setShowList(false);
            }}
            onNew={() => {
              chat.startNewChat();
              setShowList(false);
            }}
            onDelete={setToDelete}
          />
        </aside>

        <section className="flex min-h-0 min-w-0 flex-1 flex-col rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2 lg:hidden">
            <Button variant="ghost" size="sm" icon={History} onClick={() => setShowList((open) => !open)}>
              Chats
            </Button>
          </div>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
            {chat.isLoadingHistory ? (
              <div className="flex justify-center py-10">
                <Spinner size={28} />
              </div>
            ) : chat.historyError ? (
              <EmptyState
                title="Could not load this chat"
                description={getErrorMessage(chat.historyError)}
                action={<Button onClick={chat.refetchHistory}>Try again</Button>}
              />
            ) : empty ? (
              <EmptyState
                icon={Sparkles}
                title="How can I help today?"
                description="Ask a question, or start with one of these."
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    {SUGGESTIONS.map((text) => (
                      <Button
                        key={text}
                        variant="secondary"
                        size="sm"
                        disabled={limitReached}
                        onClick={() => chat.send(text)}
                      >
                        {text}
                      </Button>
                    ))}
                  </div>
                }
              />
            ) : (
              chat.messages.map((message) => <MessageBubble key={message.id} message={message} />)
            )}

            {chat.pendingText !== null && (
              <>
                <MessageBubble
                  message={{
                    id: 'pending',
                    role: 'user',
                    content: chat.pendingText,
                    createdAt: new Date().toISOString(),
                  }}
                />
                <div className="flex items-center gap-2 px-2 text-sm text-slate-500">
                  <Spinner size={16} label="Thinking" />
                  Thinking…
                </div>
              </>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="border-t border-slate-200 p-3">
            {limitReached && (
              <p className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                Today&apos;s AI limit is used up. It resets at midnight (PKT).
              </p>
            )}
            <ChatInput
              onSend={chat.send}
              sending={chat.isSending}
              disabled={limitReached}
              placeholder="Ask something about your business…"
            />
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={isDeleting}
        title="Delete chat"
        message={`Delete "${toDelete?.title}"? This cannot be undone.`}
        confirmLabel="Delete"
      />
    </>
  );
}
