import { useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { chatService } from '../services/chatService';
import { useMatchStore } from '../store/matchStore';
import { useUIStore } from '../store/uiStore';
import { ChatMessage } from '../types/chat';

const EMPTY_MESSAGES: ChatMessage[] = [];

export function useChat(matchId: string) {
  const setInitialChat = useMatchStore((s) => s.setInitialChat);
  const appendChat = useMatchStore((s) => s.appendChat);
  const messages = useMatchStore((s) => s.chatByMatch[matchId] ?? EMPTY_MESSAGES);
  const addToast = useUIStore((s) => s.addToast);

  useEffect(() => {
    if (!matchId) return;
    let active = true;
    chatService
      .getMessages(matchId)
      .then((res) => {
        if (active) setInitialChat(matchId, res.messages);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [matchId, setInitialChat]);

  const sendMutation = useMutation({
    mutationFn: (text: string) => chatService.sendMessage(matchId, text),
    onSuccess: (msg) => {
      appendChat(matchId, msg);
    },
    onError: (err: Error) => {
      addToast(err.message || 'Message could not be sent', 'error');
    },
  });

  return {
    messages,
    sendMessage: sendMutation.mutateAsync,
    isSending: sendMutation.isPending,
    error: sendMutation.error,
  };
}
