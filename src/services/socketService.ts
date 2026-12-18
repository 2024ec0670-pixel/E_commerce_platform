import { io, type Socket } from 'socket.io-client';
import type {
  ConnectionMode,
  RealtimeEventMap,
  SocketConnectionStatus,
} from '../types/marketplace';

type EventName = keyof RealtimeEventMap;
type Listener<K extends EventName> = (payload: RealtimeEventMap[K]) => void;

const CHANNEL_NAME = 'mercato_atelier_realtime_v1';

class MarketplaceSocketService {
  private socket: Socket | null = null;
  private channel: BroadcastChannel | null = null;
  private listeners = new Map<EventName, Set<(payload: unknown) => void>>();
  private statusListeners = new Set<(status: SocketConnectionStatus) => void>();
  private status: SocketConnectionStatus = 'disconnected';
  private mode: ConnectionMode = 'local';
  private joinedVendorRooms = new Set<string>();
  private joinedOrderRooms = new Set<string>();

  constructor() {
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(CHANNEL_NAME);
      this.channel.onmessage = (event) => {
        if (this.mode !== 'local') return;
        const data = event.data as { event: EventName; payload: unknown };
        if (data?.event) {
          this.dispatchLocal(data.event, data.payload as never);
        }
      };
    }
  }

  public getStatus(): SocketConnectionStatus {
    return this.status;
  }

  public onStatusChange(cb: (status: SocketConnectionStatus) => void): () => void {
    this.statusListeners.add(cb);
    cb(this.status);
    return () => {
      this.statusListeners.delete(cb);
    };
  }

  private setStatus(next: SocketConnectionStatus) {
    this.status = next;
    this.statusListeners.forEach((cb) => cb(next));
  }

  public connect(mode: ConnectionMode, socketUrl: string, authToken?: string) {
    this.mode = mode;

    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }

    if (mode === 'local' || !socketUrl.trim()) {
      this.setStatus('connected');
      return;
    }

    this.setStatus('connecting');

    this.socket = io(socketUrl.trim(), {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 8,
      reconnectionDelay: 1200,
      auth: authToken ? { token: authToken } : undefined,
    });

    this.socket.on('connect', () => {
      this.setStatus('connected');
      this.socket?.emit('catalog:join');
      this.joinedVendorRooms.forEach((vendorId) => {
        this.socket?.emit('vendor:join', { vendorId });
      });
      this.joinedOrderRooms.forEach((orderId) => {
        this.socket?.emit('order:join', { orderId });
      });
    });

    this.socket.on('disconnect', () => {
      if (this.mode === 'remote') {
        this.setStatus('disconnected');
      }
    });

    this.socket.on('connect_error', () => {
      if (this.mode === 'remote') {
        this.setStatus('error');
      }
    });

    const events: EventName[] = [
      'product:created',
      'product:updated',
      'product:deleted',
      'inventory:updated',
      'order:created',
      'order:status_updated',
    ];

    events.forEach((evt) => {
      this.socket?.on(evt, (payload) => {
        this.dispatchLocal(evt, payload);
      });
    });
  }

  public joinVendorRoom(vendorId: string) {
    this.joinedVendorRooms.add(vendorId);
    if (this.mode === 'remote' && this.socket?.connected) {
      this.socket.emit('vendor:join', { vendorId });
    }
  }

  public leaveVendorRoom(vendorId: string) {
    this.joinedVendorRooms.delete(vendorId);
    if (this.mode === 'remote' && this.socket?.connected) {
      this.socket.emit('vendor:leave', { vendorId });
    }
  }

  public joinOrderRoom(orderId: string) {
    this.joinedOrderRooms.add(orderId);
    if (this.mode === 'remote' && this.socket?.connected) {
      this.socket.emit('order:join', { orderId });
    }
  }

  public on<K extends EventName>(event: K, listener: Listener<K>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    const wrapped = listener as (payload: unknown) => void;
    set.add(wrapped);
    return () => {
      this.listeners.get(event)?.delete(wrapped);
    };
  }

  public broadcastLocal<K extends EventName>(event: K, payload: RealtimeEventMap[K]) {
    this.dispatchLocal(event, payload);
    this.channel?.postMessage({ event, payload });
  }

  private dispatchLocal<K extends EventName>(event: K, payload: RealtimeEventMap[K]) {
    const set = this.listeners.get(event);
    if (!set) return;
    set.forEach((listener) => listener(payload));
  }
}

export const socketService = new MarketplaceSocketService();
