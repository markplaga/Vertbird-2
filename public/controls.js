const phone = document.body.classList.contains("remote"),
  $ = (id) => document.getElementById(id);
document.body.insertAdjacentHTML(
  "beforeend",
  `<footer>
<label>Throttle <b id="tv"></b><input aria-label="Throttle" id="th" type=range value=50 step=0.1><small>0% <span>W / S</span> 100%</small></label>
<article><small>Altitude</small><output id="alt">–</output><small id="rpm"></small></article>
<label>Pitch <b id="pv"></b><input aria-label="Pitch" id="pt" type=range min=-100 value=0><small>REV <span>A / D</span> FWD</small></label>
</footer>`,
);
const th = $("th"),
  pt = $("pt"),
  keys = new Set();
let socket;
export function set(t, p) {
  th.value = t;
  pt.value = p;
  for (let el of [th, pt])
    el.style.setProperty(
      "--v",
      (el === th ? +th.value : 50 + pt.value / 2) + "%",
    );
  $("tv").textContent = th.value + "%";
  $("pv").textContent = Math.round(pt.value * 0.22) + "°";
}
function change() {
  set(th.value, pt.value);
  if (phone)
    socket?.send({ t: "ctl", thr: th.value / 100, pit: pt.value / 100 });
}
th.oninput = pt.oninput = change;
pt.onchange = () => {
  pt.value = 0;
  change();
};
onkeydown = (e) => keys.add(e.key.toLowerCase());
onkeyup = (e) => {
  keys.delete(e.key.toLowerCase());
  if ("ad".includes(e.key)) {
    pt.value = 0;
    change();
  }
};
onblur = () => {
  keys.clear();
  pt.value = 0;
  change();
};
setInterval(() => {
  if (!keys.size) return;
  th.value = +th.value + 0.5 * keys.has("w") - 0.5 * keys.has("s");
  if (keys.has("a") || keys.has("d"))
    pt.value = 70 * (keys.has("d") - keys.has("a"));
  change();
}, 30);
set(50, 0);
export function display(a, r) {
  $("alt").textContent = a + " cm";
  $("rpm").textContent = r + " RPM";
  if (!phone && socket)
    socket.send({
      t: "state",
      a,
      r,
      goal: $("goal").textContent,
      thr: +th.value,
      pit: +pt.value,
    });
}
import "./link.js";
import QR from "qrcode";
let last = 0;
if (phone) {
  document
    .querySelectorAll("[data-c]")
    .forEach(
      (b) => (b.onclick = () => socket?.send({ t: "cmd", c: b.dataset.c })),
    );
  const join = () => {
    const id = $("pin").value;
    if (!/^\d{6}$/.test(id))
      return ($("connection").textContent = "Use six digits");
    socket?.close();
    $("connection").textContent = "Looking for simulator…";
    socket = window.OCLink(
      id,
      "remote",
      (m) => {
        if (m.t === "state") {
          last = Date.now();
          $("connection").textContent = "Connected · " + id;
          display(m.a, m.r);
          $("goal").textContent = m.goal;
          if (!document.querySelector("input:active")) set(m.thr, m.pit);
        }
      },
      (s) => {
        if (s === "nohost")
          $("connection").textContent = "Check the code and reconnect";
      },
    );
    socket.send({ t: "hello" });
  };
  document.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    join();
  };
  if (location.hash) {
    $("pin").value = location.hash.slice(1);
    join();
  }
  setInterval(() => {
    socket?.send({ t: "hello" });
    if (last && Date.now() - last > 4000)
      $("connection").textContent = "Connection lost · Retrying…";
  }, 1000);
} else {
  $("pair").onclick = async () => {
    $("modal").showModal();
    if (socket) return;
    const id = String(
      100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000),
    );
    $("code").textContent = id;
    socket = window.OCLink(
      id,
      "host",
      (m) => {
        if (m.t === "hello" || m.t === "ctl") {
          last = Date.now();
          $("pair").textContent = "Connected";
          $("statusText").textContent = "Remote connected";
        }
        if (m.t === "cmd") {
          if (m.c === "start") $("reset").click();
          if (m.c === "view") $("view").click();
          if (m.c === "next") {
            let mode = $("mode");
            mode.selectedIndex = (mode.selectedIndex + 1) % mode.length;
            mode.onchange();
          }
        }
        if (m.t === "ctl" && Number.isFinite(m.thr) && Number.isFinite(m.pit))
          set(100 * m.thr, 100 * m.pit);
      },
      (s) => {
        if (!last)
          $("statusText").textContent =
            s === "relay"
              ? "Ready for pairing"
              : s === "connecting"
                ? "Connecting…"
                : "Relay unavailable · Same browser only";
      },
    );
    const url = new URL("remote.html", location.href);
    url.search = location.search;
    url.hash = id;
    $("link").href = $("link").textContent = url.href;
    $("qr").src = await QR.toDataURL(url.href, { width: 215, margin: 2 });
  };
  setInterval(() => {
    if (last && Date.now() - last > 3000) {
      set(th.value, 0);
      last = 0;
      $("pair").textContent = "Pair remote";
      $("statusText").textContent = "Remote disconnected";
    }
  }, 500);
  $("closeBtn").onclick = () => $("modal").close();
}
