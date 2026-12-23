import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import { useCurrentUser } from '../stores/authStore';
import type { Chat } from '../types';

export const CHATS_KEY = ['chats'];
const chatKey = (id: number | undefined) => ['chat', id];

/** Chats about listings. The chat with support has its own page, see useSupportChat. */
export const useChats = () => {
  const user = useCurrentUser();
  return useQuery({
    queryKey: CHATS_KEY,
    queryFn: async () => (await api.get<Chat[]>('/chats/')).data,
    enabled: !!user,
  });
};

export const useChat = (id: number | undefined) =>
  useQuery({
    queryKey: chatKey(id),
    queryFn: async () => (await api.get<Chat>(`/chats/${id}/`)).data,
    enabled: Number.isInteger(id),
  });

export const useSupportChat = () =>
  useQuery({
    queryKey: ['supportChat'],
    queryFn: async () => (await api.get<Chat>('/support-chat/')).data,
  });

/** Opens the chat about a listing. The server returns the existing chat if there is one. */
export const useOpenChat = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { item: number; recipient: number }) =>
      (await api.post<Chat>('/chats/', data)).data,
    onSuccess: chat => {
      queryClient.setQueryData(chatKey(chat.id), chat);
      queryClient.invalidateQueries({ queryKey: CHATS_KEY });
    },
  });
};
