import { useAuthStore } from '../stores/authStore';
import { refreshAccessToken } from './api';

const CLOSE_UNAUTHORIZED = 4001;
const CLOSE_FORBIDDEN = 4003;
const MAX_RECONNECT_DELAY = 30_000;
// Proxies close connections that are silent for a minute.
const PING_INTERVAL = 30_000;

interface SocketHandlers<Event> {
  onEvent: (event: Event) => void;
  onOpen?: () => void;
}

/** A WebSocket that authenticates itself and reconnects until it is closed. */
export class Socket<Event extends { type: string }> {
  private socket: WebSocket | null = null;
  private reconnectTimer?: number;
  private pingTimer?: number;
  private attempts = 0;
  private isClosed = false;

  constructor(
    private readonly path: string,
    private readonly handlers: SocketHandlers<Event>,
  ) {
    this.connect();
  }

  send(message: object): boolean {
    if (this.socket?.readyState !== WebSocket.OPEN) return false;
    this.socket.send(JSON.stringify(message));
    return true;
  }

  close() {
    this.isClosed = true;
    window.clearTimeout(this.reconnectTimer);
    window.clearInterval(this.pingTimer);
    this.socket?.close();
  }

  private connect() {
    const { accessToken } = useAuthStore.getState();
    const url = new URL(this.path, window.location.origin);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    // Browsers cannot send headers with a WebSocket, so the token goes to the query string.
    url.searchParams.set('token', accessToken ?? '');

    const socket = new WebSocket(url);
    this.socket = socket;
    socket.onopen = () => {
      this.pingTimer = window.setInterval(() => this.send({ type: 'ping' }), PING_INTERVAL);
      this.handlers.onOpen?.();
    };
    socket.onmessage = message => {
      this.attempts = 0;
      this.handlers.onEvent(JSON.parse(message.data));
    };
    socket.onclose = ({ code }) => {
      window.clearInterval(this.pingTimer);
      if (!this.isClosed && code !== CLOSE_FORBIDDEN) {
        this.reconnect(code === CLOSE_UNAUTHORIZED);
      }
    };
  }

  private reconnect(needsNewToken: boolean) {
    const delay = Math.min(1000 * 2 ** this.attempts, MAX_RECONNECT_DELAY);
    this.attempts += 1;
    this.reconnectTimer = window.setTimeout(async () => {
      if (needsNewToken) {
        try {
          await refreshAccessToken();
        } catch {
          if (!useAuthStore.getState().user) return; // the session is over
        }
      }
      if (!this.isClosed) this.connect();
    }, delay);
  }
}
