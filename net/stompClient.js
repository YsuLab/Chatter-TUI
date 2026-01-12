// src/net/stompClient.js
import { Client } from "@stomp/stompjs";
import WebSocket from "ws";

export function createStompChatClient({ url, onStatus, onRoomMessage }) {
  const client = new Client({
    webSocketFactory: () => new WebSocket(url),
    reconnectDelay: 1000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,
    debug: () => {}, // keep quiet; you can log if needed
  });

  let subscription = null;
  let currentRoom = null;

  client.onConnect = () => onStatus("connected");
  client.onWebSocketClose = () => onStatus("disconnected");
  client.onStompError = (frame) => onStatus(`stomp-error: ${frame.headers["message"] || "unknown"}`);

  function connect() {
    onStatus("connecting");
    client.activate();
  }

  function disconnect() {
    subscription?.unsubscribe();
    subscription = null;
    currentRoom = null;
    client.deactivate();
    onStatus("disconnected");
  }

  function subscribeRoom(roomId) {
    if (!client.connected) return false;

    subscription?.unsubscribe();
    currentRoom = roomId;

    const topic = `/topic/rooms/${roomId}`;
    subscription = client.subscribe(topic, (frame) => {
      // Your backend sends JSON ChatMessageResponse
      try {
        const msg = JSON.parse(frame.body);
        onRoomMessage(roomId, msg);
      } catch {
        onRoomMessage(roomId, { sender: "server", content: frame.body, sentAt: new Date().toISOString() });
      }
    });

    return true;
  }

  function sendMessage(roomId, payload) {
    if (!client.connected) return false;
    client.publish({
      destination: `/app/rooms/${roomId}/send`,
      body: JSON.stringify(payload),
    });
    return true;
  }

  return { connect, disconnect, subscribeRoom, sendMessage, getCurrentRoom: () => currentRoom };
}
