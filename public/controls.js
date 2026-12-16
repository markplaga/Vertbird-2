const phone = document.body.classList.contains("remote"),
  $ = (id) => document.getElementById(id);
function lever(id, title, up, down, keys) {
  const power = id === "th";
  return `<label class="lever"><span>${title}</span><small>▲ ${up}</small>
 <div class="slot"><div class="travel"><i></i></div>
 <input aria-label="${title}" aria-orientation="vertical" id="${id}" type="range" min="${power ? 0 : -100}" max="100" step="${power ? 0.1 : 1}" value="${power ? 50 : 0}"></div>
 <small>▼ ${down}</small><b id="${power ? "tv" : "pv"}"></b><kbd>${keys}</kbd></label>`;
}
if (!phone)
  document.body.insertAdjacentHTML(
    "beforeend",
    `<footer>
<label>Throttle <b id="tv"></b><input aria-label="Throttle" id="th" type=range value=50 step=0.1><small>0% <span>W / S</span> 100%</small></label>
<article><small>Altitude</small><output id="alt">–</output><small id="rpm"></small></article>
<label>Pitch <b id="pv"></b><input aria-label="Pitch" id="pt" type=range min=-100 value=0><small>REV <span>A / D</span> FWD</small></label>
</footer>`,
  );
else
  document.body.insertAdjacentHTML(
    "beforeend",
    `<footer aria-label="Flight controls">
 ${lever("th", "Power", "Up", "Down", "W / S")}
 <article><div id="dial" aria-hidden="true"><div id="bearing"></div></div><small>Altitude</small><output id="alt">–</output><small id="rpm">– RPM</small></article>
 ${lever("pt", "Pitch", "Fwd", "Rev", "D / A")}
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
    (phone ? el.parentElement : el).style.setProperty(
      "--v",
      (el === th ? +th.value : 50 + pt.value / 2) + "%",
    );
  $("tv").textContent = th.value + "%";
  $("pv").textContent = Math.round(pt.value * 0.22) + "°";
}
function change() {
  sentAt = performance.now();
  set(th.value, pt.value);
  if (phone)
    socket?.send({ t: "ctl", thr: th.value / 100, pit: pt.value / 100 });
}
const held = new Map();
let sentAt = 0;
if (!phone) {
  th.oninput = pt.oninput = change;
  pt.onchange = () => {
    pt.value = 0;
    change();
  };
} else
  for (const el of [th, pt]) {
    el.oninput = change;
    const move = (e) => {
      if (held.get(el) !== e.pointerId) return;
      const box = el.previousElementSibling.getBoundingClientRect();
      const frac = Math.min(
        1,
        Math.max(0, (box.bottom - e.clientY) / box.height),
      );
      el.value = el === th ? 100 * frac : 200 * frac - 100;
      change();
    };
    el.onpointerdown = (e) => {
      e.preventDefault();
      if (held.has(el)) return;
      held.set(el, e.pointerId);
      el.setPointerCapture(e.pointerId);
      move(e);
    };
    el.onpointermove = move;
    el.onlostpointercapture =
      el.onpointercancel =
      el.onpointerup =
        (e) => {
          if (held.get(el) !== e.pointerId) return;
          held.delete(el);
          if (el === pt) {
            pt.value = 0;
            change();
          }
        };
  }
pt.onkeyup = (e) => {
  if (e.key.startsWith("Arrow")) {
    pt.value = 0;
    change();
  }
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
  held.clear();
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
export function display(a, r, angle = 0) {
  if (phone) $("bearing").style.transform = "rotate(" + -angle + "rad)";
  $("alt").textContent = a + " cm";
  $("rpm").textContent = r + " RPM";
  if (!phone && socket)
    socket.send({
      t: "state",
      angle,
      room: $("room").selectedIndex,
      rooms: [...$("room").options].map((o) => o.text),
      modes: [...$("mode").options].map((o) => o.text),
      full: document.body.classList.contains("immersive"),
      mode: $("mode").selectedIndex,
      audio: $("sound").getAttribute("aria-pressed") === "true",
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
  $("room").onchange = () =>
    socket?.send({ t: "cmd", c: "room" + $("room").selectedIndex });
  $("choose").onchange = () =>
    socket?.send({ t: "cmd", c: "mode" + $("choose").selectedIndex });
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
        if (m.t === "state" && Array.isArray(m.modes) && !$("choose").length) {
          $("choose").replaceChildren(
            ...m.modes.map((label) => new Option(label)),
          );
          $("choose").hidden = false;
        }
        if (m.t === "state") {
          if (Array.isArray(m.rooms) && !$("room").length) {
            $("room").replaceChildren(
              ...m.rooms.map((label) => new Option(label)),
            );
            $("room").hidden = false;
          }
          if ($("room").selectedIndex !== m.room)
            $("room").selectedIndex = m.room;
          document.body.classList.add("paired");
          const toggle = $("restore");
          toggle.hidden = false;
          toggle.dataset.c = m.full ? "restore" : "fullscreen";
          toggle.textContent = m.full ? "Exit fullscreen" : "Enter fullscreen";
          $("audio").hidden = false;
          $("audio").textContent = m.audio ? "Mute" : "Sound";
          if ($("choose").selectedIndex !== m.mode)
            $("choose").selectedIndex = m.mode;
          last = Date.now();
          $("connection").textContent = "Connected · " + id;
          display(m.a, m.r, m.angle);
          $("goal").textContent = m.goal;
          if (!held.size && performance.now() - sentAt > 300) set(m.thr, m.pit);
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
    if (last && Date.now() - last > 4000) {
      document.body.classList.remove("paired");
      $("restore").hidden = true;
      $("connection").textContent = "Connection lost · Retrying…";
    }
  }, 1000);
} else {
  let recovering = false;
  $("modal").addEventListener("close", () => {
    recovering = false;
  });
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
        if (["hello", "ctl", "cmd"].includes(m.t)) {
          if (recovering) $("modal").close();
          last = Date.now();
          $("pair").textContent = "Connected";
          $("statusText").textContent = "Remote connected";
        }

        if (m.t === "cmd") {
          if (
            /^room[0-9]+$/.test(m.c) &&
            Number(m.c.slice(4)) < $("room").length
          ) {
            $("room").selectedIndex = Number(m.c.slice(4));
            $("room").onchange();
          }
          if (m.c === "fullscreen") enterFullscreen();
          if (m.c === "restore") leaveFullscreen();
          if (m.c === "sound") $("sound").click();
          if (/^mode[0-9]+$/.test(m.c)) {
            const index = Number(m.c.slice(4));
            if (index < $("mode").length) {
              $("mode").selectedIndex = index;
              $("mode").onchange();
            }
          }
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
      $("statusText").textContent = "Connection lost · Scan to reconnect";
      recovering = true;
      if (!$("modal").open) {
        $("modal").showModal();
        $("modal").scrollTop = 0;
      }
    }
  }, 500);
  $("closeBtn").onclick = () => $("modal").close();
}

function leaveFullscreen() {
  document.body.classList.remove("immersive");
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
async function enterFullscreen() {
  $("modal").close();
  document.body.classList.add("immersive");
  if (
    document.fullscreenElement ||
    navigator.userActivation?.isActive === false
  )
    return;
  try {
    await document.documentElement.requestFullscreen?.({
      navigationUI: "hide",
    });
  } catch {
    // Keep the unobstructed canvas on browsers without native fullscreen.
  }
}
if (!phone) {
  $("fullscreen").onclick = enterFullscreen;
  // A remote message cannot supply browser user activation. A tap on the
  // simulator itself can complete native fullscreen after remote entry.
  document.addEventListener("click", (e) => {
    if (
      e.target.tagName === "CANVAS" &&
      document.body.classList.contains("immersive") &&
      !document.fullscreenElement
    )
      enterFullscreen();
  });
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement) leaveFullscreen();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") leaveFullscreen();
  });
  document.addEventListener("dblclick", leaveFullscreen);
  let tapped = 0;
  document.addEventListener("touchend", () => {
    const now = Date.now();
    if (now - tapped < 340) leaveFullscreen();
    tapped = now;
  });
}
