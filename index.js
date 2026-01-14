// src/index.js
import { createState, pushMessage, clearUnread } from "./state.js";
import { createStompChatClient } from "./net/stompClient.js";
import { createUi } from "./ui/appUi.js";

const state = createState();

// This is a commit made purely to
// show my dedication to my commit
// streak


// IMPORTANT: use your LAN IP if you want to connect to a remote backend
// For local: ws://localhost:8080/ws
const WS_URL = process.env.CHAT_WS_URL || "ws://localhost:8080/ws";

const net = createStompChatClient({
  url: WS_URL,
  onStatus: (s) => {
    state.status = s;
    ui.refresh();
  },
  onRoomMessage: (roomId, msg) => {
    pushMessage(state, roomId, msg);
    ui.refresh();
  },
});

const ui = createUi({
  state,
  onSelectRoom: (roomId) => {
    state.currentRoom = roomId;
    clearUnread(state, roomId);

    const ok = net.subscribeRoom(roomId);
    if (!ok) ui.logSystem("Not connected yet; will subscribe after connect.");
    ui.refresh();
  },
  onSubmitInput: (text) => {
    const t = text.trim();
    if (!t) return;

    // simple commands
    if (t.startsWith("/nick ")) {
      state.nickname = t.slice(6).trim() || state.nickname;
      ui.logSystem(`nickname set to ${state.nickname}`);
      ui.refresh();
      return;
    }
    if (t.startsWith("/join ")) {
      const room = t.slice(6).trim();
      if (room && !state.rooms.includes(room)) state.rooms.push(room);
      state.currentRoom = room || state.currentRoom;
      clearUnread(state, state.currentRoom);
      net.subscribeRoom(state.currentRoom);
      ui.refresh();
      return;
    }

    // normal message
    const payload = { sender: state.nickname, content: t };
    const ok = net.sendMessage(state.currentRoom, payload);
    if (!ok) ui.logSystem("Not connected; message not sent.");
    ui.refresh();
  },
});

// start network
net.connect();

// try initial subscribe once connected
const trySub = setInterval(() => {
  if (state.status === "connected") {
    net.subscribeRoom(state.currentRoom);
    ui.logSystem(`connected to ${WS_URL}`);
    ui.refresh();
    clearInterval(trySub);
  }
}, 200);
