import { useEffect, useRef, useState, useCallback } from 'react';
import { API_BASE_URL } from '@/lib/apiClient';

export interface WebSocketMessage {
    type: string;
    payload: unknown;
}

interface UseWebSocketOptions {
    url?: string;
    token?: string | null;
    orderIds?: number[];
    enabled?: boolean;
    onMessage?: (message: WebSocketMessage) => void;
    onConnect?: () => void;
    onDisconnect?: () => void;
    onError?: (error: Event) => void;
    reconnect?: boolean;
    reconnectInterval?: number;
}

function defaultWsUrl(): string {
    if (process.env.NEXT_PUBLIC_WS_URL) {
        return process.env.NEXT_PUBLIC_WS_URL;
    }
    const base = API_BASE_URL.replace(/^http/, 'ws');
    return `${base}/ws`;
}

export function useWebSocket({
    url,
    token,
    orderIds,
    enabled = true,
    onMessage,
    onConnect,
    onDisconnect,
    onError,
    reconnect = true,
    reconnectInterval = 4000,
}: UseWebSocketOptions) {
    const [isConnected, setIsConnected] = useState(false);
    const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null);
    const wsRef = useRef<WebSocket | null>(null);
    const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const unmountedRef = useRef(false);

    const onMessageRef = useRef(onMessage);
    const onConnectRef = useRef(onConnect);
    const onDisconnectRef = useRef(onDisconnect);
    const onErrorRef = useRef(onError);
    onMessageRef.current = onMessage;
    onConnectRef.current = onConnect;
    onDisconnectRef.current = onDisconnect;
    onErrorRef.current = onError;

    const orderIdsKey = (orderIds ?? []).join(',');

    const closeSocket = useCallback(() => {
        if (reconnectTimeoutRef.current) {
            clearTimeout(reconnectTimeoutRef.current);
            reconnectTimeoutRef.current = null;
        }
        if (wsRef.current) {
            const s = wsRef.current;
            wsRef.current = null;
            s.onopen = null;
            s.onmessage = null;
            s.onerror = null;
            s.onclose = null;
            try {
                s.close();
            } catch {
                // ignore
            }
        }
        setIsConnected(false);
    }, []);

    const connect = useCallback(() => {
        if (unmountedRef.current || !enabled || !token) return;
        closeSocket();

        const targetBase = url || defaultWsUrl();
        const sep = targetBase.includes('?') ? '&' : '?';
        const fullUrl = `${targetBase}${sep}token=${encodeURIComponent(token)}`;

        try {
            const ws = new WebSocket(fullUrl);
            wsRef.current = ws;

            ws.onopen = () => {
                if (unmountedRef.current) return;
                setIsConnected(true);
                const ids = orderIdsKey ? orderIdsKey.split(',').map(Number).filter(Boolean) : [];
                ws.send(
                    JSON.stringify({
                        type: 'subscribe',
                        token,
                        order_ids: ids.length > 0 ? ids : undefined,
                    })
                );
                onConnectRef.current?.();
            };

            ws.onmessage = (event) => {
                if (unmountedRef.current) return;
                try {
                    const msg: WebSocketMessage = JSON.parse(event.data);
                    setLastMessage(msg);
                    onMessageRef.current?.(msg);
                } catch {
                    // ignore malformed frames
                }
            };

            ws.onerror = (event) => {
                if (!unmountedRef.current) {
                    onErrorRef.current?.(event);
                }
            };

            ws.onclose = () => {
                if (unmountedRef.current) return;
                setIsConnected(false);
                onDisconnectRef.current?.();
                if (reconnect && !unmountedRef.current) {
                    reconnectTimeoutRef.current = setTimeout(() => {
                        connect();
                    }, reconnectInterval);
                }
            };
        } catch {
            // schedule reconnect on error
        }
    }, [url, token, orderIdsKey, enabled, reconnect, reconnectInterval, closeSocket]);

    useEffect(() => {
        unmountedRef.current = false;
        connect();
        return () => {
            unmountedRef.current = true;
            closeSocket();
        };
    }, [connect, closeSocket]);

    const sendMessage = useCallback((message: WebSocketMessage) => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify(message));
        }
    }, []);

    return {
        isConnected,
        lastMessage,
        sendMessage,
        reconnect: connect,
        disconnect: closeSocket,
    };
}
