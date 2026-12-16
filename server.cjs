const app = require("express")(),
  { WebSocketServer } = require("ws");
const port = process.env.PORT || 8080;
app.use(require("express").static("docs"));
const rooms = new Map();
new WebSocketServer({
  server: app.listen(port, () =>
    console.log("Flight simulator on port " + port),
  ),
  path: "/ws",
  maxPayload: 1024,
}).on("connection", (s) => {
  let id, role, room;
  const send = (to, m) => to.send(JSON.stringify(m));
  s.on("message", (data) => {
    let m;
    try {
      m = JSON.parse(data);
    } catch {
      return;
    }
    if (!m) return;
    if (!room) {
      if (
        m.t !== "join" ||
        !/^\d{6}$/.test(m.room) ||
        !["host", "remote"].includes(m.role)
      )
        return s.close();
      id = m.room;
      role = m.role;
      if (role === "host") {
        if (rooms.has(id)) return send(s, { t: "error", msg: "Code busy" });
        rooms.set(id, { host: s, phones: new Set() });
      }
      room = rooms.get(id);
      if (!room) return send(s, { t: "nohost" });
      if (role === "remote") room.phones.add(s);
      return send(s, { t: "joined", remotes: room.phones.size });
    }
    if (role === "host" && m.t === "state")
      for (const p of room.phones) send(p, m);
    if (role === "remote" && ["ctl", "cmd", "hello"].includes(m.t))
      send(room.host, m);
  });
  s.on("close", () => {
    if (!room) return;
    if (role === "host") {
      rooms.delete(id);
      for (const p of room.phones) p.close();
    } else room.phones.delete(s);
  });
});
