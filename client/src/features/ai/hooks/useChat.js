// Chat ki state ek jagah: konsi chat khuli hai, uske messages, jawab ka intezar, aur naya sawal bhejna.
//
// Kaise kaam karta hai:
//   - Khuli chat ke messages server se aate hain (useGetConversationMessagesQuery).
//   - Naya sawal bhejte waqt user ka text `pendingText` mein foran dikhta hai.
//   - Jawab aate hi sawal+jawab dono RTK Query ke cache mein jod diye jate hain (dobara server se nahi mangwate).
//   - Nakaam hone par text input mein rehta hai (send() false deta hai), user dobara bhej sakta hai.

import { useState } from 'react';
import { toast } from 'sonner';
import { aiApi, useGetConversationMessagesQuery, useSendMessageMutation } from '../../../api/aiApi.js';
import { getErrorMessage } from '../../../api/helpers.js';
import { useAppDispatch } from '../../../app/hooks.js';

const NO_MESSAGES = [];

export function useChat() {
  const dispatch = useAppDispatch();
  const [conversationId, setConversationId] = useState(null); // null = nayi chat
  const [pendingText, setPendingText] = useState(null);
  const [sendMessage] = useSendMessageMutation();

  const history = useGetConversationMessagesQuery(conversationId, { skip: !conversationId });
  // currentData: sirf isi chat ka data (purani chat ka nahi), is liye chat badalte waqt purane messages nahi jhalakte
  const messages = conversationId ? (history.currentData ?? NO_MESSAGES) : NO_MESSAGES;

  const send = async (text) => {
    setPendingText(text);
    try {
      const result = await sendMessage({ message: text, conversationId }).unwrap();

      const userMessage = {
        id: `local-${Date.now()}`,
        role: 'user',
        content: text,
        toolsUsed: [],
        createdAt: new Date().toISOString(),
      };
      const assistantMessage = {
        id: result.reply.id,
        role: 'assistant',
        content: result.reply.content,
        toolsUsed: result.toolsUsed,
        createdAt: result.reply.createdAt,
      };

      if (conversationId) {
        dispatch(
          aiApi.util.updateQueryData('getConversationMessages', result.conversationId, (draft) => {
            draft.push(userMessage, assistantMessage);
          }),
        );
      } else {
        // Nayi chat: uska cache abhi bana nahi, is liye seedha likh dete hain
        await dispatch(
          aiApi.util.upsertQueryData('getConversationMessages', result.conversationId, [userMessage, assistantMessage]),
        );
      }
      setConversationId(result.conversationId);
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error));
      return false;
    } finally {
      setPendingText(null);
    }
  };

  return {
    conversationId,
    openConversation: setConversationId,
    startNewChat: () => setConversationId(null),
    messages,
    isLoadingHistory: Boolean(conversationId) && history.isFetching && history.currentData === undefined,
    historyError: conversationId ? history.error : undefined,
    refetchHistory: history.refetch,
    pendingText,
    isSending: pendingText !== null,
    send,
  };
}
