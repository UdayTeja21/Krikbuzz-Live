import { WS_BASE_URL } from './api';
import { WsStatus } from '../store/matchStore';

export type WsMessageHandler = (data: Record<string, any>) => void;
export type WsStatusHandler = (status: WsStatus) => void;

export class MatchWebSocketClient {
  private ws: WebSocket | null = null;
  private matchId: string;
  private getSinceSeq: () => number;
  private onMessage: WsMessageHandler;
  private onStatus: WsStatusHandler;
  private reconnectAttempt = 0;
  private reconnectTimer: number | null = null;
  private pingTimer: number | null = null;
  private manuallyClosed = false;

  constructor(
    matchId: string,
    getSinceSeq: () => number,
    onMessage: WsMessageHandler,
    onStatus: WsStatusHandler
  ) {
    this.matchId = matchId;
    this.getSinceSeq = getSinceSeq;
    this.onMessage = onMessage;
    this.onStatus = onStatus;
  }

  connect() {
    this.manuallyClosed = false;
    this.openSocket();
  }

  private openSocket() {
    if (this.manuallyClosed) return;
    const since = this.getSinceSeq();
    const url = `${WS_BASE_URL}/ws?matchId=${encodeURIComponent(this.matchId)}&since=${since}`;

    this.onStatus(this.reconnectAttempt > 0 ? 'reconnecting' : 'connecting');
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      this.reconnectAttempt = 0;
      this.onStatus('connected');
      this.startPing();
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data?.type === 'pong') return;
        this.onMessage(data);
      } catch {
        // ignore malformed message
      }
    };

    ws.onclose = () => {
      this.stopPing();
      if (!this.manuallyClosed) {
        this.scheduleReconnect();
      } else {
        this.onStatus('disconnected');
      }
    };

    ws.onerror = () => {
      ws.close();
    };
  }

  private startPing() {
    this.stopPing();
    this.pingTimer = window.setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.ws.send('ping');
      }
    }, 20000);
  }

  private stopPing() {
    if (this.pingTimer !== null) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private scheduleReconnect() {
    this.onStatus('reconnecting');
    const delay = Math.min(15000, 1000 * Math.pow(2, this.reconnectAttempt));
    this.reconnectAttempt += 1;
    this.reconnectTimer = window.setTimeout(() => {
      this.openSocket();
    }, delay);
  }

  disconnect() {
    this.manuallyClosed = true;
    this.stopPing();
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      const socket = this.ws;
      this.ws = null;
      socket.onmessage = null;
      socket.onerror = null;
      socket.onclose = null;
      if (socket.readyState === WebSocket.CONNECTING) {
        // Avoid browser "WebSocket is closed before the connection is established" warning in StrictMode
        socket.onopen = () => socket.close();
      } else if (socket.readyState === WebSocket.OPEN) {
        socket.close();
      }
    }
    this.onStatus('disconnected');
  }
}
