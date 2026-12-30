// Sawal likhne ka box. Enter = bhejo, Shift+Enter = nayi line. 2000 characters ki hadd (server ki hadd bhi yahi hai).
// onSend(text) true de to box khali ho jata hai; false (error) par text wahin rehta hai.

import { useState } from 'react';
import { Send } from 'lucide-react';
import Button from '../../../components/ui/Button.jsx';

const MAX_LENGTH = 2000;

export default function ChatInput({ onSend, sending, disabled, placeholder }) {
  const [text, setText] = useState('');
  const trimmed = text.trim();
  const blocked = disabled || sending;

  const submit = async () => {
    if (!trimmed || blocked) return;
    if (await onSend(trimmed)) setText('');
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="flex items-end gap-2"
    >
      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            submit();
          }
        }}
        rows={2}
        maxLength={MAX_LENGTH}
        disabled={disabled}
        placeholder={placeholder}
        aria-label="Message"
        className="block max-h-40 min-h-[2.75rem] w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:ring-2 focus:ring-brand-500 focus:outline-none disabled:bg-slate-100"
      />
      <Button type="submit" icon={Send} loading={sending} disabled={disabled || !trimmed} aria-label="Send message">
        Send
      </Button>
    </form>
  );
}
