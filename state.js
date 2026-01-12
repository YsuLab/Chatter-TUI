// src/state.js
export function createState() {
  return {
    nickname: "anon",
    rooms: ["general", "dev", "random"],
    currentRoom: "general",
    status: "disconnected",
    messages: new Map(), // roomId -> array
    unread: new Map(),   // roomId -> count
  };
}

export function pushMessage(state, roomId, msg) {
  const arr = state.messages.get(roomId) ?? [];
  arr.push(msg);
  state.messages.set(roomId, arr);

  if (roomId !== state.currentRoom) {
    state.unread.set(roomId, (state.unread.get(roomId) ?? 0) + 1);
  }
}

export function clearUnread(state, roomId) {
  state.unread.set(roomId, 0);
}
