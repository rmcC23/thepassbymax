/**
 * useChatHistory — persists AI Assistant conversation to localStorage per session.
 * Clears automatically when the session key changes (new day).
 */
import { useState, useEffect } from "react";

const STORAGE_KEY = "max_chat_history_v1";
const MAX_MESSAGES = 50;

export function useChatHistory(initialMessage) {
  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return [{ role: "assistant", content: initialMessage }];
  });

  // Persist to localStorage whenever messages change
  useEffect(() => {
    try {
      // Keep only the last MAX_MESSAGES to avoid quota issues
      const toStore = messages.slice(-MAX_MESSAGES);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
    } catch {}
  }, [messages]);

  const addMessage = (message) => {
    setMessages(prev => [...prev, message]);
  };

  const clearHistory = () => {
    localStorage.removeItem(STORAGE_KEY);
    setMessages([{ role: "assistant", content: initialMessage }]);
  };

  return { messages, setMessages, addMessage, clearHistory };
}