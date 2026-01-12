// src/ui/appUi.js
import blessed from "neo-blessed";
import { styleText } from "util";

export function createUi({ state, onSelectRoom, onSubmitInput }) {
  const screen = blessed.screen({
    smartCSR: true,
    fullUnicode: true,
    title: "Chatter",
    dockBorders: true,
  });

  screen.enableMouse();

  const topBar = blessed.box({
    parent: screen,
    top: 0,
    left: 0,
    height: 1,
    width: "100%",
    tags: true,
    content: "",
  });

  const rooms = blessed.list({
    parent: screen,
    label: " ROOMS ",
    top: 1,
    left: 0,
    width: "25%",
    height: "89%",
    border: "line",
    keys: true,
    vi: true,
    mouse: true,
    scrollable: true,
    style: {
      border: { fg: "cyan" },
      selected: { bg: "blue", fg: "white" },
    },
  });

  const chat = blessed.log({
    parent: screen,
    label: " CHAT ",
    top: 1,
    left: "25%",
    width: "75%",
    height: "89%",
    border: "line",
    mouse: true,
    keys: true,
    vi: true,
    scrollable: true,
    alwaysScroll: true,
    tags: true,
    style: { border: { fg: "white" } },
  });

  const input = blessed.textbox({
    parent: screen,
    bottom: 0,
    left: 0,
    width: "100%",
    height: "10%",
    border: "line",
    inputOnFocus: true,
    mouse: true,
    keys: true,
    style: { border: { fg: "green" } },
  });

  function formatRoomLabel(roomId) {
    const u = state.unread.get(roomId) ?? 0;
    return u > 0 ? `${roomId} {gray-fg}(${u}){/}` : roomId;
  }

  function renderRooms() {
    rooms.setItems(state.rooms.map(formatRoomLabel));
    const idx = Math.max(0, state.rooms.indexOf(state.currentRoom));
    rooms.select(idx);
  }

  function setStatusLine() {
    topBar.setContent(
      `{bold}Chatter{/}  room={cyan-fg}${state.currentRoom}{/}  nick={green-fg}${state.nickname}{/}  status=${state.status}`
    );
  }

  function renderChat(roomId) {
    chat.setContent("");
    const arr = state.messages.get(roomId) ?? [];
    for (const m of arr) {
      const t = (m.sentAt ? new Date(m.sentAt) : new Date()).toLocaleTimeString();
      chat.log(`{gray-fg}${t}{/} {bold}{cyan-fg}${m.content}{/}:{/} ${m.sender}`);
    }
  }

  rooms.on("select", (_, index) => {
    const roomId = state.rooms[index];
    if (!roomId) return;
    onSelectRoom(roomId);
  });

  input.on("submit", (text) => {
    onSubmitInput(text ?? "");
    input.clearValue();
    input.focus();
  });

  screen.key(["q", "C-c"], () => process.exit(0));
  screen.key(["tab"], () => {
    // quick focus toggle
    if (screen.focused === input) rooms.focus();
    else input.focus();
    screen.render();
  });

  function logSystem(line) {
    chat.log(`{magenta-fg}*{/} ${line}`);
  }

  function refresh() {
    setStatusLine();
    renderRooms();
    renderChat(state.currentRoom);
    screen.render();
  }

  // initial
  renderRooms();
  setStatusLine();
  rooms.focus();
  screen.render();

  return { refresh, logSystem };
}
