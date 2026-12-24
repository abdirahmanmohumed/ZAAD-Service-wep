const KEY = "momo_demo_v2";
const FEE_RATE = 0.005;     // 0.5% khidmad (demo)
const USSD_CODE = "*999#";  // koodh demo ah
const app = document.getElementById("app");
const nav = document.getElementById("nav");
const toastEl = document.getElementById("toast");
const $ = id => document.getElementById(id);

function load() {
  const base = { balance: 100, pin: "1234", history: [], contacts: [] };
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) return Object.assign(base, d); } catch (e) {}
  return base;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
let state = load();
let loggedIn = false, hideBal = false, backTo = null;

const money = n => "$" + Number(n).toFixed(2);
const round2 = n => Math.round(n * 100) / 100;
const validNum = n => /^\d{9,10}$/.test(n);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nowStr = () => new Date().toLocaleString("so-SO");
const newId = () => "TX" + Date.now().toString(36).toUpperCase();
const contactName = num => { const c = state.contacts.find(c => c.num === num); return c ? c.name : ""; };

let toastTimer;
function toast(text, type) {
  toastEl.textContent = text;
  toastEl.className = "toast show " + (type || "");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
}
function setNav(on, tab) {
  nav.hidden = !on;
  nav.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
}
function show(html) { app.innerHTML = html; app.scrollTop = 0; }
function topbar(title, withBack) {
  return `<div class="topbar">${withBack ? '<button class="back" id="back">‹</button>' : ""}<h2>${title}</h2></div>`;
}

function doTransfer(num, amt, pin) {
  if (!validNum(num)) return { error: "Lambarka ma sax ah" };
  if (!(amt > 0)) return { error: "Qadar sax ah gali" };
  if (pin !== state.pin) return { error: "PIN khalad ah" };
  const fee = round2(amt * FEE_RATE);
  const total = round2(amt + fee);
  if (total > state.balance) return { error: "Haraagaagu kuma filna (" + money(total) + " ayaa loo baahan yahay)" };
  state.balance = round2(state.balance - total);
  const tx = { id: newId(), type: "out", num, amt, fee, balanceAfter: state.balance, date: nowStr() };
  state.history.unshift(tx);
  state.history = state.history.slice(0, 50);
  save();
  return { tx };
}

function pinPad(title, sub, onDone, backFn) {
  let v = "";
  show(`<div class="pinwrap">
    ${backFn ? '<button class="back" id="pback">‹</button>' : ""}
    <h2>${title}</h2><p class="sub">${sub}</p>
    <div class="dots" id="dots"><i></i><i></i><i></i><i></i></div>
    <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, "", 0, "⌫"].map(k => k === "" ? "<span></span>" : `<button data-k="${k}">${k}</button>`).join("")}</div>
  </div>`);
  const dots = [...app.querySelectorAll("#dots i")];
  const paint = () => dots.forEach((d, i) => d.classList.toggle("on", i < v.length));
  app.querySelector(".pad").onclick = e => {
    const b = e.target.closest("button"); if (!b) return;
    const k = b.dataset.k;
    if (k === "⌫") v = v.slice(0, -1); else if (v.length < 4) v += k;
    paint();
    if (v.length === 4) { const x = v; setTimeout(() => { v = ""; paint(); onDone(x); }, 120); }
  };
  if (backFn) $("pback").onclick = backFn;
}
function shakeDots() {
  const d = $("dots"); if (!d) return;
  d.classList.remove("shake"); void d.offsetWidth; d.classList.add("shake");
}

function loginScreen() {
  loggedIn = false; setNav(false);
  pinPad("ZAAD SERVICE", "Gali PIN-kaaga (demo: 1234)", p => {
    if (p === state.pin) { loggedIn = true; homeScreen(); }
    else { shakeDots(); toast("PIN khalad ah", "err"); }
  });
  app.querySelector(".pinwrap").insertAdjacentHTML("beforeend", `<p class="hint" style="margin-top:14px">DEMO BARASHO — lacag dhab ah ma jirto</p><button class="link" id="ussd">Habka USSD (${USSD_CODE})</button>`);
  $("ussd").onclick = ussdDialScreen;
}

function row(h, i) {
  const name = h.type === "out" ? (contactName(h.num) || h.num) : "Lacag lagu daray";
  return `<li data-i="${i}"><span class="ic">${h.type === "out" ? "↗" : "↙"}</span>
    <span class="tx">${esc(name)}<small>${esc(h.date)}</small></span>
    <span class="am ${h.type}">${h.type === "out" ? "-" : "+"}${money(h.amt)}</span></li>`;
}

function homeScreen() {
  setNav(true, "home"); backTo = homeScreen;
  const rec = state.history.slice(0, 3).map(row).join("") || '<p class="empty">Weli wax dhaqdhaqaaq ah ma jiro</p>';
  show(`
    <div class="hero">
      <span class="demo-tag">DEMO</span>
      <div class="hello"><span>Mobile Money</span><button class="chip" id="lock">Ka bax</button></div>
      <p class="lbl">Haraagaaga</p>
      <div class="bal">${hideBal ? "••••" : money(state.balance)}</div>
      <button class="chip" id="eye">${hideBal ? "Tus" : "Qari"}</button>
    </div>
    <div class="grid">
      <button data-go="balance"><b>1</b>Check balance</button>
      <button data-go="send"><b>2</b>Send money</button>
      <button data-go="more"><b>3</b>Other options</button>
      <button data-go="ussd"><b>#</b>USSD</button>
    </div>
    <h3>Dhaqdhaqaaqii u dambeeyay</h3>
    <ul class="list">${rec}</ul>`);
  $("lock").onclick = loginScreen;
  $("eye").onclick = () => { hideBal = !hideBal; homeScreen(); };
}

function balanceScreen() {
  setNav(true, "home");
  const out = state.history.filter(h => h.type === "out");
  const sent = round2(out.reduce((s, h) => s + h.amt, 0));
  const fees = round2(out.reduce((s, h) => s + (h.fee || 0), 0));
  show(`${topbar("Check balance", true)}
    <div class="bigbal"><div class="hint">Haraagaaga hadda</div><div class="n">${money(state.balance)}</div></div>
    <div class="stats"><div>Wadarta la diray<b>${money(sent)}</b></div><div>Khidmadda<b>${money(fees)}</b></div>
    <div>Tirada dirista<b>${out.length}</b></div><div>Numbarada<b>${state.contacts.length}</b></div></div>`);
  $("back").onclick = homeScreen;
}

function sendScreen(pre) {
  pre = pre || {};
  setNav(true, "send");
  const opts = state.contacts.map((c, i) => `<option value="${i}">${esc(c.name)} — ${esc(c.num)}</option>`).join("");
  show(`${topbar("Send money", false)}
    ${state.contacts.length ? `<label>Qof la kaydiyey</label><select id="pick"><option value="">— Dooro —</option>${opts}</select>` : ""}
    <label>Lambarka</label><input id="num" inputmode="numeric" placeholder="9 ilaa 10 lambar" value="${esc(pre.num || "")}">
    <label>Qadarka ($)</label><input id="amt" type="number" min="0.01" step="0.01" placeholder="0.00" value="${esc(pre.amt || "")}">
    <p class="hint">Khidmad: ${(FEE_RATE * 100).toFixed(1)}%</p>
    <button class="btn" id="go">Sii wad</button>`);
  if ($("pick")) $("pick").onchange = () => { const c = state.contacts[$("pick").value]; if (c) $("num").value = c.num; };
  $("go").onclick = () => {
    const num = $("num").value.replace(/\s/g, "");
    const amtRaw = $("amt").value;
    const amt = round2(parseFloat(amtRaw));
    if (!validNum(num)) return toast("Lambarka ma sax ah", "err");
    if (!(amt > 0)) return toast("Qadar sax ah gali", "err");
    setNav(false);
    pinPad("Xaqiiji", "Dir " + money(amt) + " ilaa " + esc(num), p => {
      const r = doTransfer(num, amt, p);
      if (r.error) {
        if (r.error === "PIN khalad ah") { shakeDots(); return toast(r.error, "err"); }
        sendScreen({ num, amt: amtRaw }); return toast(r.error, "err");
      }
      receiptScreen(r.tx, homeScreen);
      toast("Waa la diray (demo)", "ok");
    }, () => sendScreen({ num, amt: amtRaw }));
  };
}

function receiptText(tx) {
  const who = contactName(tx.num);
  return ["RASIID — MOBILE MONEY DEMO", "(demo barasho ah, lacag dhab ah ma aha)", "-----------------------------",
    "ID:        " + tx.id, "Taariikh:  " + tx.date, "Nooca:     " + (tx.type === "out" ? "Dirid" : "Lacag lagu daray"),
    "Qofka:     " + tx.num + (who ? " (" + who + ")" : ""), "Qadarka:   " + money(tx.amt),
    "Khidmad:   " + money(tx.fee || 0), "Haraaga:   " + (tx.balanceAfter != null ? money(tx.balanceAfter) : "—")].join("\n");
}
function receiptScreen(tx, backFn) {
  setNav(true, "history");
  const who = contactName(tx.num);
  const r = (a, b) => `<div class="r"><span>${a}</span><span>${b}</span></div>`;
  show(`${topbar("Rasiid", true)}
    <div class="receipt"><div class="ok">✔ ${tx.type === "out" ? "Waa la diray" : "Waa la daray"}</div>
      ${r("ID", esc(tx.id))}${r("Taariikh", esc(tx.date))}${r("Qofka", esc(tx.num) + (who ? " (" + esc(who) + ")" : ""))}
      ${r("Qadarka", money(tx.amt))}${r("Khidmad", money(tx.fee || 0))}${r("Haraaga", tx.balanceAfter != null ? money(tx.balanceAfter) : "—")}
      <div class="note">DEMO — lacag dhab ah ma aha</div></div>
    <button class="btn" id="dl">Soo deg rasiidka (.txt)</button>
    <button class="btn alt" id="done">Dhammaad</button>`);
  $("back").onclick = backFn; $("done").onclick = backFn;
  $("dl").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([receiptText(tx)], { type: "text/plain;charset=utf-8" }));
    a.download = "rasiid-" + tx.id + ".txt";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
}

function historyScreen() {
  setNav(true, "history"); backTo = historyScreen;
  const items = state.history.map(row).join("") || '<p class="empty">Weli wax dhaqdhaqaaq ah ma jiro</p>';
  show(`${topbar("Taariikhda", false)}<p class="hint">Taabo dhaqdhaq si aad rasiidka u aragto</p><ul class="list" style="margin-top:10px">${items}</ul>`);
}

function moreScreen() {
  setNav(true, "more");
  show(`${topbar("Other options", false)}
    <ul class="list menu" id="menu">
      <li data-m="contacts"><span class="ic">👥</span><span class="tx">Numbarada la kaydiyey</span><span class="ar">›</span></li>
      <li data-m="pin"><span class="ic">🔒</span><span class="tx">Beddel PIN</span><span class="ar">›</span></li>
       <li data-m="ussd"><span class="ic">#</span><span class="tx">Habka USSD (${USSD_CODE})</span><span class="ar">›</span></li>
      <li data-m="reset"><span class="ic">🗑</span><span class="tx">Tirtir xogta (reset)</span><span class="ar">›</span></li>
      <li data-m="logout"><span class="ic">⏻</span><span class="tx">Ka bax</span><span class="ar">›</span></li>
    </ul>`);
  $("menu").onclick = e => {
    const li = e.target.closest("li[data-m]"); if (!li) return;
    const m = li.dataset.m;
    if (m === "contacts") contactsScreen();
    else if (m === "pin") changePin();
    else if (m === "ussd") ussdDialScreen();
    else if (m === "logout") loginScreen();
    else if (m === "topup") {
      state.balance = round2(state.balance + 50);
      state.history.unshift({ id: newId(), type: "in", num: "Demo", amt: 50, fee: 0, balanceAfter: state.balance, date: nowStr() });
      
    } else if (m === "reset") {
      if (confirm("Xogta oo dhan ma tirtiraa?")) {
        try { localStorage.removeItem(KEY); } catch (e) {}
        state = load(); loginScreen();
      }
    }
  };
}

function contactsScreen() {
  setNav(true, "more");
  const items = state.contacts.map((c, i) => `<li><span class="ic">${esc(c.name.charAt(0).toUpperCase())}</span>
    <span class="tx">${esc(c.name)}<small>${esc(c.num)}</small></span><button class="del" data-del="${i}">Tirtir</button></li>`).join("")
    || '<p class="empty">Weli lambar lama kaydin</p>';
  show(`${topbar("Numbarada", true)}
    <ul class="list plain" id="list">${items}</ul>
    <h3>Ku dar mid cusub</h3>
    <input id="cname" maxlength="30" placeholder="Magaca">
    <input id="cnum" inputmode="numeric" placeholder="Lambarka (9 ilaa 10 lambar)">
    <button class="btn" id="add">Ku dar</button>`);
  $("back").onclick = moreScreen;
  $("add").onclick = () => {
    const name = $("cname").value.trim(), num = $("cnum").value.replace(/\s/g, "");
    if (!name) return toast("Magac gali", "err");
    if (!validNum(num)) return toast("Lambarka ma sax ah", "err");
    if (state.contacts.some(c => c.num === num)) return toast("Lambarkan hore ayaa loo kaydiyey", "err");
    state.contacts.push({ name, num }); save(); contactsScreen(); toast("Waa la kaydiyey", "ok");
  };
  $("list").onclick = e => {
    const b = e.target.closest("[data-del]"); if (!b) return;
    state.contacts.splice(Number(b.dataset.del), 1); save(); contactsScreen();
  };
}

function changePin() {
  setNav(false);
  pinPad("PIN-ka hadda", "Gali PIN-kaaga hadda", old => {
    if (old !== state.pin) { shakeDots(); return toast("PIN khalad ah", "err"); }
    pinPad("PIN cusub", "Gali 4 lambar", n1 => {
      pinPad("Ku celi", "Ku celi PIN-ka cusub", n2 => {
        if (n1 !== n2) { toast("PIN-yadu isma waafaqsana", "err"); return moreScreen(); }
        state.pin = n1; save(); moreScreen(); toast("PIN waa la beddelay", "ok");
      }, moreScreen);
    }, moreScreen);
  }, moreScreen);
}

function ussdDialScreen() {
  setNav(false);
  const leave = loggedIn ? moreScreen : loginScreen;
  show(`${topbar("Wicitaan USSD", true)}
    <input id="dial" class="dial" inputmode="tel" placeholder="${USSD_CODE}">
    <button class="btn" id="call">Wac</button>
    <p class="hint" style="text-align:center;margin-top:10px">Qor ${USSD_CODE} kadibna taabo Wac</p>`);
  $("back").onclick = leave;
  $("call").onclick = () => {
    if ($("dial").value.trim() === USSD_CODE) ussdStep("pin", {});
    else toast("Koodh khalad ah. Isku day " + USSD_CODE, "err");
  };
}
function ussdShow(text, onSend, opts) {
  opts = opts || {};
  show(`<pre class="ussd">${esc(text)}</pre>
    ${opts.end ? "" : `<input id="reply" ${opts.secret ? 'type="password"' : ""} inputmode="numeric" autocomplete="off"><button class="btn" id="send">Dir</button>`}
    <button class="btn alt" id="cancel">${opts.end ? "Xidh" : "Jooji"}</button>`);
  $("cancel").onclick = loggedIn ? moreScreen : loginScreen;
  if (!opts.end) { $("send").onclick = () => onSend($("reply").value.trim()); $("reply").focus(); }
}
function ussdStep(step, ctx) {
  const again = t => ussdStep(step, Object.assign({}, ctx, { note: t }));
  const note = ctx.note ? ctx.note + "\n\n" : "";
  if (step === "pin") return ussdShow(note + "Gali PIN-kaaga:", v => v === state.pin ? ussdStep("menu", {}) : again("PIN khalad ah."), { secret: true });
  if (step === "menu") return ussdShow(note + "Mobile Money Demo\n1. Check balance\n2. Send money\n3. Other options", v => {
    if (v === "1") ussdShow("Haraagaagu waa " + money(state.balance), null, { end: true });
    else if (v === "2") ussdStep("num", {});
    else if (v === "3") ussdStep("other", {});
    else ussdStep("menu", { note: "Doorasho khalad ah." });
  });
  if (step === "num") return ussdShow(note + "Gali lambarka qofka:", v => validNum(v) ? ussdStep("amt", { num: v }) : again("Lambarka ma sax ah."));
  if (step === "amt") return ussdShow(note + "Gali qadarka ($):", v => { const a = round2(parseFloat(v)); a > 0 ? ussdStep("conf", { num: ctx.num, amt: a }) : again("Qadar sax ah gali."); });
  if (step === "conf") return ussdShow(note + "Dir " + money(ctx.amt) + " ilaa " + ctx.num + "\nGali PIN si aad u xaqiijiso:", v => {
    const r = doTransfer(ctx.num, ctx.amt, v);
    if (r.error) return ussdShow(r.error, null, { end: true });
    ussdShow("Waa la diray (demo)\nID: " + r.tx.id + "\nQadar: " + money(r.tx.amt) + "\nKhidmad: " + money(r.tx.fee) + "\nHaraaga: " + money(r.tx.balanceAfter), null, { end: true });
  }, { secret: true });
  if (step === "other") return ussdShow(note + "Other options\n1. Dhaqdhaqaaqii u dambeeyay\n2. Dib u noqo", v => {
    if (v === "1") {
      const last = state.history.slice(0, 5).map(h => (h.type === "out" ? "-" : "+") + money(h.amt) + " " + (contactName(h.num) || h.num)).join("\n");
      ussdShow(last || "Weli wax dhaqdhaqaaq ah ma jiro", null, { end: true });
    } else if (v === "2") ussdStep("menu", {});
    else ussdStep("other", { note: "Doorasho khalad ah." });
  });
}
 
app.addEventListener("click", e => {
  const go = e.target.closest("[data-go]");
  if (go) {
    const g = go.dataset.go;
    if (g === "balance") balanceScreen(); else if (g === "send") sendScreen();
    else if (g === "more") moreScreen(); else if (g === "ussd") ussdDialScreen();
    return;
  }
  const li = e.target.closest("li[data-i]");
  if (li && state.history[li.dataset.i]) receiptScreen(state.history[li.dataset.i], backTo || homeScreen);
});
nav.addEventListener("click", e => {
  const b = e.target.closest("button[data-tab]"); if (!b) return;
  ({ home: homeScreen, send: sendScreen, history: historyScreen, more: moreScreen })[b.dataset.tab]();
});

(function tick() {
  $("clock").textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
  setTimeout(tick, 30000);
})();

loginScreen();
