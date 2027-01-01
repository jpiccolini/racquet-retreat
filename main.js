// ============================================================
// RACQUET RETREAT 2027 — main page (Feb booking + June in Europe)
// The winter options, ballots and idea board live on archive.html (app.js).
// This page only needs names and comments: the June cards and the June
// group conversation use the same "comments" collection and rules.
// ============================================================

import { R } from "./data.js";
import { firebaseConfig, NAMES } from "./config.js";

const DEMO = !firebaseConfig.apiKey || firebaseConfig.apiKey.startsWith("PASTE");
const FIREBASE = "https://www.gstatic.com/firebasejs/10.12.2";
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const when = (t) => { const d = t?.toDate ? t.toDate() : t ? new Date(t) : null; return d ? d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "just now"; };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const load = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };

let me = load("rr27-me") || "";   // same key as the archive page, so the name carries over
let comments = [];
let api = null;
const openTalk = new Set(["june-talk"]);

// ---------- Storage ----------
async function startFirebase() {
  const [app, auth, fs] = await Promise.all([
    import(`${FIREBASE}/firebase-app.js`), import(`${FIREBASE}/firebase-auth.js`), import(`${FIREBASE}/firebase-firestore.js`)]);
  const fbApp = app.initializeApp(firebaseConfig);
  const a = auth.getAuth(fbApp), db = fs.getFirestore(fbApp);
  const uid = (await auth.signInAnonymously(a)).user.uid;
  fs.onSnapshot(fs.query(fs.collection(db, "comments"), fs.orderBy("createdAt")), (snap) => {
    comments = snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) })); render();
  });
  api = {
    uid,
    addComment: (resortId, text) => fs.addDoc(fs.collection(db, "comments"), { resortId, text, by: me, uid, createdAt: fs.serverTimestamp() }),
    deleteComment: (c) => fs.deleteDoc(fs.doc(db, "comments", c.id)),
  };
}
function startDemo() {
  const id = () => Math.random().toString(36).slice(2);
  comments = [{ id: "c1", resortId: "june-talk", text: "Example: the second or third week of June works for me.", by: "Russell", uid: "demo", createdAt: new Date(Date.now() - 864e5) }];
  api = {
    uid: "me",
    addComment: async (resortId, text) => { comments.push({ id: id(), resortId, text, by: me, uid: "me", createdAt: new Date() }); render(); },
    deleteComment: async (c) => { comments = comments.filter((x) => x !== c); render(); },
  };
  $("demoNote").innerHTML = '<div class="demo">Demo mode: comments here are examples and nothing is saved.</div>';
}

// ---------- Names ----------
function renderWho() {
  $("who").innerHTML = NAMES.map((n) => `<button type="button" data-me="${esc(n)}" aria-pressed="${n === me}">${esc(n)}</button>`).join("");
  $("whoHint").textContent = me ? "" : "Tap your name so your comments are signed.";
}
$("who").addEventListener("click", (e) => { const b = e.target.closest("[data-me]"); if (b) { me = b.dataset.me; store("rr27-me", me); renderWho(); render(); } });

// ---------- June cards and conversation ----------
function talkBlock(r, title = "Comments") {
  const list = comments.filter((c) => c.resortId === r.id);
  return `<details class="talk" data-talk="${r.id}" ${openTalk.has(r.id) ? "open" : ""}>
    <summary>${esc(title)}${list.length ? `<span class="cmt-count">${list.length}</span>` : ""}</summary>
    <ul>${list.map((c) => `<li><b>${esc(c.by)}</b> ${esc(c.text)} <span class="incl">${when(c.createdAt)}</span>${c.uid === api?.uid ? ` <button type="button" class="linkbtn" data-delc="${c.id}">delete</button>` : ""}</li>`).join("") || '<li class="incl">No comments yet.</li>'}</ul>
    <form data-cform="${r.id}"><input type="text" maxlength="500" placeholder="${me ? "Add a comment as " + esc(me) : "Tap your name at the top to comment"}" aria-label="Comment on ${esc(r.name)}"><button class="btn" type="submit">Post</button></form>
  </details>`;
}
function card(r) {
  const chip = r.eng === "country" ? `<span class="tag eng">English-speaking</span>` : r.eng === "works" ? `<span class="tag eng">English works here</span>` : "";
  return `<article class="card is-someday" id="${r.id}">
    <div class="left">
      <div class="card-top"><span class="tag">${esc(r.region)}</span><span class="tag">${esc(r.sports)}</span>${chip}</div>
      <div><h3>${esc(r.name)}</h3><div class="place">${esc(r.place)}</div></div>
      <p class="desc">${esc(r.program)}</p>
      ${r.flag ? `<div class="flag">${esc(r.flag)}</div>` : ""}
      <div class="travel">✈ ${esc(r.travel)}</div>
      <div class="src">Sources: ${r.src.map((s) => `<a href="${s[1]}" target="_blank" rel="noopener">${esc(s[0])}</a>`).join(" · ")}</div>
    </div>
    <dl class="kv right">
      <dt>Coaching</dt><dd>${esc(r.coach)}</dd>
      <dt>Rough cost</dt><dd class="num">${esc(r.price)}</dd>
      <dt>June</dt><dd>${esc(r.season)}</dd>
      <dt>Language</dt><dd>${esc(r.lang)}</dd>
    </dl>
    ${talkBlock(r)}
  </article>`;
}
function render() {
  $("juneTalk").innerHTML = talkBlock({ id: "june-talk", name: "the June trip" }, "Group conversation");
  $("juneCards").innerHTML = R.filter((r) => r.sport === "june").map(card).join("");
}

const june = $("june");
june.addEventListener("toggle", (e) => { const t = e.target.closest("[data-talk]"); if (t) t.open ? openTalk.add(t.dataset.talk) : openTalk.delete(t.dataset.talk); }, true);
june.addEventListener("click", async (e) => {
  const del = e.target.closest("[data-delc]"); if (!del) return;
  const c = comments.find((x) => x.id === del.dataset.delc);
  if (c) { try { await api.deleteComment(c); } catch (err) { flash(del, "Couldn't delete that."); } }
});
june.addEventListener("submit", async (e) => {
  const f = e.target.closest("[data-cform]"); if (!f) return;
  e.preventDefault();
  const input = f.querySelector("input"), text = input.value.trim();
  if (!text) return;
  if (!me) { input.value = ""; input.placeholder = "Tap your name at the top first"; $("who").scrollIntoView({ behavior: "smooth", block: "center" }); return; }
  if (!api) { flash(f, "Still connecting. Try again in a moment."); return; }
  try { openTalk.add(f.dataset.cform); await api.addComment(f.dataset.cform, text); input.value = ""; }
  catch (err) { flash(f, "Couldn't post that. Try again."); }
});
function flash(el, msg) { const s = document.createElement("span"); s.className = "status err"; s.textContent = " " + msg; el.after(s); setTimeout(() => s.remove(), 4000); }

// ---------- Start ----------
renderWho(); render();
if (DEMO) { startDemo(); render(); }
else startFirebase().catch((err) => { console.error(err); flash($("juneTalk"), "Couldn't connect. Reload to try again."); });
