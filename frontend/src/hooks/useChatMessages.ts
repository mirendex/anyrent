import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api, { UPLOAD_TIMEOUT } from '../lib/api';
import { getErrorMessage } from '../lib/errors';
import { Socket } from '../lib/socket';
import type { Message } from '../types';
import { CHATS_KEY } from './useChats';

/** If the socket did not confirm a message in this time, it is sent again through the REST API. */
const CONFIRMATION_TIMEOUT = 10_000;

/** A message that the server has not confirmed yet. */
export interface OutgoingMessage {
  tempId: string;
  content: string;
  file: File | null;
  createdAt: string;
  status: 'sending' | 'failed';
  /** Why it was not sent, for the user. */
  error?: string;
}

type ChatEvent =
  | { type: 'chat_message'; message: Message }
  | { type: 'messages_read'; reader_id: number; message_ids: number[] }
  | { type: 'error'; error: string; temp_id: string | null }
  | { type: 'pong' };

const messagesKey = (chatId: number) => ['messages', chatId];

/**
 * Puts the messages that came through the socket while the list was loading back into it.
 * Both lists start from the newest message.
 */
export function mergeMessages(loaded: Message[], current: Message[] = []): Message[] {
  const newestId = loaded[0]?.id ?? 0;
  return [...current.filter(({ id }) => id > newestId), ...loaded];
}

/** Messages of a chat, newest first, with live updates and sending. */
export function useChatMessages(chatId: number) {
  const queryClient = useQueryClient();
  const socketRef = useRef<Socket<ChatEvent> | null>(null);
  const [outgoing, setOutgoing] = useState<OutgoingMessage[]>([]);

  const query = useQuery({
    queryKey: messagesKey(chatId),
    queryFn: async () => {
      const { data } = await api.get<Message[]>(`/chats/${chatId}/messages/`);
      return mergeMessages(data, queryClient.getQueryData(messagesKey(chatId)));
    },
  });

  const updateMessages = useCallback(
    (update: (messages: Message[]) => Message[]) =>
      queryClient.setQueryData<Message[]>(messagesKey(chatId), messages => messages && update(messages)),
    [queryClient, chatId],
  );

  const setStatus = useCallback((tempId: string, status: OutgoingMessage['status'], error?: string) => {
    setOutgoing(items => items.map(item => (item.tempId === tempId ? { ...item, status, error } : item)));
  }, []);

  const handleSavedMessage = useCallback(
    (message: Message) => {
      // The list may be still loading, `mergeMessages` will add the rest.
      queryClient.setQueryData<Message[]>(messagesKey(chatId), (messages = []) =>
        messages.some(({ id }) => id === message.id) ? messages : [message, ...messages],
      );
      setOutgoing(items => items.filter(({ tempId }) => tempId !== message.temp_id));
      queryClient.invalidateQueries({ queryKey: CHATS_KEY });
    },
    [queryClient, chatId],
  );

  useEffect(() => {
    const markAsRead = () => {
      if (document.visibilityState === 'visible') socket.send({ type: 'read_all' });
    };
    const handleEvent = (event: ChatEvent) => {
      if (event.type === 'chat_message') {
        handleSavedMessage(event.message);
        markAsRead();
      } else if (event.type === 'messages_read') {
        const readIds = new Set(event.message_ids);
        updateMessages(messages =>
          messages.map(message => (readIds.has(message.id) ? { ...message, is_read: true } : message)),
        );
        queryClient.invalidateQueries({ queryKey: CHATS_KEY });
      } else if (event.type === 'error' && event.temp_id) {
        setStatus(event.temp_id, 'failed', event.error);
      }
    };

    const socket = new Socket<ChatEvent>(`/ws/chat/${chatId}/`, {
      onEvent: handleEvent,
      onOpen: () => {
        // Something may have come while there was no connection.
        queryClient.invalidateQueries({ queryKey: messagesKey(chatId) });
        markAsRead();
      },
    });
    socketRef.current = socket;
    document.addEventListener('visibilitychange', markAsRead);
    return () => {
      document.removeEventListener('visibilitychange', markAsRead);
      socket.close();
      setOutgoing([]);
    };
  }, [chatId, queryClient, handleSavedMessage, setStatus, updateMessages]);

  const sendThroughApi = useCallback(
    async ({ tempId, content, file }: OutgoingMessage) => {
      const form = new FormData();
      form.append('content', content);
      form.append('temp_id', tempId);
      if (file) form.append('attachment', file);
      try {
        const { data } = await api.post<Message>(`/chats/${chatId}/messages/`, form, {
          timeout: UPLOAD_TIMEOUT,
        });
        handleSavedMessage(data);
      } catch (error) {
        setStatus(tempId, 'failed', getErrorMessage(error));
      }
    },
    [chatId, handleSavedMessage, setStatus],
  );

  const deliver = useCallback(
    (message: OutgoingMessage) => {
      const { tempId, content, file } = message;
      const isSent = !file && socketRef.current?.send({ type: 'message', message: content, temp_id: tempId });
      if (!isSent) {
        sendThroughApi(message);
      }
    },
    [sendThroughApi],
  );

  // The server recognizes a repeated message by its temporary id, so sending it twice is safe.
  useEffect(() => {
    const unconfirmed = outgoing.filter(({ status, file }) => status === 'sending' && !file);
    if (unconfirmed.length === 0) return;
    const timer = window.setTimeout(() => unconfirmed.forEach(sendThroughApi), CONFIRMATION_TIMEOUT);
    return () => window.clearTimeout(timer);
  }, [outgoing, sendThroughApi]);

  /** Sends the text, the files, or both. The text becomes the caption of the first file. */
  const send = useCallback(
    (content: string, files: File[] = []) => {
      const attachments = files.length > 0 ? files : [null];
      const messages = attachments.map((file, index): OutgoingMessage => ({
        tempId: crypto.randomUUID(),
        content: index === 0 ? content.trim() : '',
        file,
        createdAt: new Date().toISOString(),
        status: 'sending',
      }));
      setOutgoing(items => [...[...messages].reverse(), ...items]);
      messages.forEach(deliver);
    },
    [deliver],
  );

  const retry = useCallback(
    (message: OutgoingMessage) => {
      setStatus(message.tempId, 'sending');
      deliver(message);
    },
    [deliver, setStatus],
  );

  const messages = query.data ?? [];
  // After a reconnect the list may bring a message before its confirmation comes.
  const savedIds = new Set(messages.map(message => message.temp_id));
  const unsaved = outgoing.filter(({ tempId }) => !savedIds.has(tempId));

  return { ...query, messages, outgoing: unsaved, send, retry };
}
