import { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  Activity, ArrowLeft, ArrowRight, Bell, Compass, ExternalLink, Globe2,
  History, Home, LockKeyhole, MoreHorizontal, Plus, Search, Settings,
  ShieldCheck, Sparkles, Star, X, LogIn, LogOut, UserRound, Clock3
} from "lucide-react";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "https://xwobalssqfjvnnnqvzqe.supabase.co";
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_1kicsqJJp2G41V7BwBJ2nA_lR-3_L1-";
const supabase = SUPABASE_KEY ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;

const apps = [
  { name: "Somtoday", group: "School", mark: "S", tone: "blue", url: "https://somtoday.nl", desc: "Schoolrooster en cijfers" },
  { name: "Google Classroom", group: "School", mark: "▣", tone: "green", url: "https://classroom.google.com", desc: "Lessen en opdrachten" },
  { name: "Google Calendar", group: "School", mark: "31", tone: "calendar", url: "https://calendar.google.com", desc: "Je planning" },
  { name: "Gmail", group: "School", mark: "M", tone: "gmail", url: "https://mail.google.com", desc: "Je inbox" },
  { name: "Cloudwise", group: "School", mark: "☁", tone: "cyan", url: "https://cloudwise.nl", desc: "Digitale leeromgeving" },
  { name: "ONLYOFFICE", group: "School", mark: "▰", tone: "office", url: "https://www.onlyoffice.com", desc: "Documenten en bestanden" },
  { name: "ChatGPT", group: "AI & Productiviteit", mark: "✳", tone: "light", url: "https://chatgpt.com", desc: "AI-assistent" },
  { name: "Claude", group: "AI & Productiviteit", mark: "✴", tone: "orange", url: "https://claude.ai", desc: "AI-assistent" },
  { name: "Gemini", group: "AI & Productiviteit", mark: "✦", tone: "gemini", url: "https://gemini.google.com", desc: "AI-assistent" },
  { name: "YouTube", group: "Entertainment", mark: "▶", tone: "youtube", url: "https://www.youtube.com", desc: "Video's bekijken" },
  { name: "Spotify", group: "Entertainment", mark: "≋", tone: "spotify", url: "https://open.spotify.com", desc: "Muziek luisteren" },
  { name: "TikTok", group: "Entertainment", mark: "♪", tone: "tiktok", url: "https://www.tiktok.com", desc: "Video's ontdekken" },
  { name: "Snapchat", group: "Entertainment", mark: "👻", tone: "snap", url: "https://web.snapchat.com", desc: "Chat en snaps" }
];
const groups = ["School", "AI & Productiviteit", "Entertainment"];

async function readApiResponse(response) {
  const raw = await response.text();
  if (!raw.trim()) throw new Error(`De browserserver gaf een leeg antwoord (HTTP ${response.status}). Controleer of npm run dev nog draait in Codespaces en start het zo nodig opnieuw.`);
  try { return JSON.parse(raw); }
  catch { throw new Error(`De browserserver gaf geen geldige JSON terug (HTTP ${response.status}). Eerste antwoord: ${raw.slice(0, 120)}`); }
}

function AppTile({ app, onOpen, favorite, onFavorite }) {
  return <button className="app-tile" onClick={() => onOpen(app)} title={app.desc}>
    <span className="tile-star" onClick={e => { e.stopPropagation(); onFavorite(app.name); }}><Star size={12} fill={favorite ? "currentColor" : "none"} /></span>
    <span className={`app-mark ${app.tone}`}>{app.mark}</span><span className="app-name">{app.name}</span>
  </button>;
}

function AuthPanel({ onDone }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const submit = async e => {
    e.preventDefault(); if (!supabase) return;
    setBusy(true); setMessage("");
    const result = mode === "signup"
      ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (result.error) setMessage(result.error.message);
    else if (mode === "signup" && !result.data.session) setMessage("Check je e-mail om je account te bevestigen.");
    else onDone?.();
  };
  return <div className="auth-screen"><form className="auth-card" onSubmit={submit}>
    <div className="auth-logo"><Compass size={23}/></div><div className="eyebrow">LEARNING BY JAKE</div>
    <h2>{mode === "login" ? "Welkom terug." : "Maak je account."}</h2>
    <p>Log in op je eigen LearningSpace-account. Je geschiedenis wordt aan jouw account gekoppeld.</p>
    <label>E-mailadres<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="jij@voorbeeld.nl"/></label>
    <label>Wachtwoord<input type="password" autoComplete={mode==="login"?"current-password":"new-password"} minLength={8} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Minimaal 8 tekens"/></label>
    <button className="primary-btn auth-submit" disabled={busy}>{busy ? "Even..." : mode==="login" ? "Inloggen" : "Account aanmaken"}</button>
    {message && <div className="auth-message">{message}</div>}
    <button type="button" className="auth-switch" onClick={()=>{setMode(mode==="login"?"signup":"login");setMessage("");}}>{mode==="login"?"Nog geen account? Maak er één aan":"Heb je al een account? Log in"}</button>
  </form></div>;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [query, setQuery] = useState("");
  const [address, setAddress] = useState("");
  const [activeUrl, setActiveUrl] = useState("");
  const [activeApp, setActiveApp] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [tab, setTab] = useState("home");
  const [showInfo, setShowInfo] = useState(false);
  const [historyItems, setHistoryItems] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [browserActive, setBrowserActive] = useState(false);
  const [browserToken, setBrowserToken] = useState("");
  const [browserTabs, setBrowserTabs] = useState([]);
  const [activeBrowserTabId, setActiveBrowserTabId] = useState("");
  const [browserBusy, setBrowserBusy] = useState(false);
  const [browserError, setBrowserError] = useState("");
  const [clock] = useState(() => new Date());

  useEffect(() => {
    if (!supabase) { setAuthReady(true); return; }
    supabase.auth.getSession().then(({data}) => { setUser(data.session?.user ?? null); setAuthReady(true); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !user) { setHistoryItems([]); return; }
    supabase.from("browsing_history").select("id,url,page_title,visited_at,visit_count").order("visited_at",{ascending:false}).limit(30)
      .then(({data}) => setHistoryItems(data || []));
  }, [user]);

  useEffect(() => {
    if (!supabase || !user) { setFavorites([]); return; }
    let alive = true;
    supabase.from("user_favorites").select("app_key").order("created_at", { ascending: true })
      .then(({ data, error }) => {
        if (alive && !error) setFavorites((data || []).map(row => row.app_key));
      });
    return () => { alive = false; };
  }, [user]);

  const filtered = useMemo(() => apps.filter(a => (a.name + " " + a.group).toLowerCase().includes(query.toLowerCase())), [query]);
  const openApp = app => { setActiveApp(app); setTab("browser"); setShowHistory(false); navigate(app.url); };
  const startBrowser = async () => {
    if (!supabase || browserBusy) return;
    setBrowserBusy(true); setBrowserError("");
    try {
      const { data } = await supabase.auth.getSession();
      const auth = { Authorization: `Bearer ${data.session?.access_token || ""}` };
      const response = await fetch("/api/browser/start", { method: "POST", headers: auth });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.error || "Browser starten is mislukt.");
      setBrowserToken(result.viewerToken); setBrowserActive(true); setActiveBrowserTabId(result.tabId); setBrowserTabs([{ id: result.tabId, label: "Startpagina" }]);
      const firstUrl = activeUrl || "https://www.google.com";
      const nav = await fetch("/api/browser/navigate", { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ url: firstUrl, tabId: result.tabId }) });
      const navResult = await readApiResponse(nav);
      if (!nav.ok) throw new Error(navResult.error || "Website openen is mislukt.");
      setActiveUrl(navResult.url); setAddress(navResult.url.replace(/^https?:\/\//, ""));
    } catch (error) { setBrowserError(error.message); }
    finally { setBrowserBusy(false); }
  };
  const stopBrowser = async (keepalive = false) => {
    try {
      const { data } = await supabase.auth.getSession();
      await fetch("/api/browser/stop", { method: "POST", headers: { Authorization: `Bearer ${data.session?.access_token || ""}` }, keepalive });
    } catch {}
    setBrowserActive(false); setBrowserToken(""); setBrowserTabs([]); setActiveBrowserTabId("");
  };
  useEffect(() => {
    if (!browserActive) return;
    const closeSession = async () => {
      const { data } = await supabase.auth.getSession();
      fetch("/api/browser/stop", { method: "POST", headers: { Authorization: `Bearer ${data.session?.access_token || ""}` }, keepalive: true }).catch(() => {});
    };
    window.addEventListener("pagehide", closeSession);
    return () => window.removeEventListener("pagehide", closeSession);
  }, [browserActive]);
  const navigate = async value => {
    const raw = value.trim(); if (!raw) return;
    const url = /^https?:\/\//i.test(raw) ? raw : raw.includes(".") && !raw.includes(" ") ? "https://" + raw : "https://www.google.com/search?q=" + encodeURIComponent(raw);
    setActiveUrl(url); setAddress(url.replace(/^https?:\/\//, "")); setActiveApp(apps.find(a => url.includes(new URL(a.url).hostname)) || null); setTab("browser"); setShowHistory(false);
    if (browserActive) {
      const { data: authData } = await supabase.auth.getSession();
      const response = await fetch("/api/browser/navigate", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${authData.session?.access_token || ""}` }, body: JSON.stringify({ url }) });
      const result = await readApiResponse(response);
      if (!response.ok) setBrowserError(result.error || "Navigeren is mislukt.");
      else { setActiveUrl(result.url); setAddress(result.url.replace(/^https?:\/\//, "")); setBrowserError(""); setBrowserTabs(current => current.map(tab => tab.id === activeBrowserTabId ? { ...tab, label: new URL(result.url).hostname } : tab)); }
    }
    if (supabase && user && /^https?:\/\//i.test(url)) {
      const title = apps.find(a => url.includes(new URL(a.url).hostname))?.name || new URL(url).hostname;
      const { data: existing } = await supabase.from("browsing_history").select("id,visit_count").eq("user_id",user.id).eq("url",url).maybeSingle();
      if (existing) await supabase.from("browsing_history").update({visited_at:new Date().toISOString(),visit_count:existing.visit_count+1,page_title:title}).eq("id",existing.id);
      else await supabase.from("browsing_history").insert({user_id:user.id,url,page_title:title});
      const {data} = await supabase.from("browsing_history").select("id,url,page_title,visited_at,visit_count").order("visited_at",{ascending:false}).limit(30);
      setHistoryItems(data || []);
    }
  };
  const browserAction = async action => {
    if (!browserActive) return;
    const { data } = await supabase.auth.getSession();
    const response = await fetch("/api/browser/action", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token || ""}` }, body: JSON.stringify({ action, tabId: activeBrowserTabId }) });
    const result = await readApiResponse(response);
    if (response.ok && result.url) { setActiveUrl(result.url); setAddress(result.url.replace(/^https?:\/\//, "")); }
    else if (!response.ok) setBrowserError(result.error || "Browseractie mislukt.");
  };
  const newBrowserTab = async () => {
    if (!browserActive) { setTab("home"); return; }
    const { data } = await supabase.auth.getSession();
    const response = await fetch("/api/browser/new-tab", { method: "POST", headers: { Authorization: `Bearer ${data.session?.access_token || ""}` } });
    const result = await readApiResponse(response);
    if (response.ok) { setActiveUrl(result.url); setAddress(result.url.replace(/^https?:\/\//, "")); setActiveApp(null); setActiveBrowserTabId(result.tabId); setBrowserTabs(current => [...current, { id: result.tabId, label: "Nieuw tabblad" }]); }
    else setBrowserError(result.error || "Nieuw tabblad openen is mislukt.");
  };
  const switchBrowserTab = async tabId => {
    const { data } = await supabase.auth.getSession();
    const response = await fetch("/api/browser/switch-tab", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token || ""}` }, body: JSON.stringify({ tabId }) });
    const result = await readApiResponse(response);
    if (response.ok) { setActiveBrowserTabId(tabId); setActiveUrl(result.url); setAddress(result.url.replace(/^https?:\/\//, "")); setActiveApp(null); }
    else setBrowserError(result.error || "Tabblad wisselen is mislukt.");
  };
  const toggleFavorite = async name => {
    if (!supabase || !user) return;
    const isFavorite = favorites.includes(name);
    setFavorites(current => isFavorite ? current.filter(x => x !== name) : [...current, name]);
    const result = isFavorite
      ? await supabase.from("user_favorites").delete().eq("user_id", user.id).eq("app_key", name)
      : await supabase.from("user_favorites").insert({ user_id: user.id, app_key: name });
    if (result.error) {
      setFavorites(current => isFavorite ? [...current, name] : current.filter(x => x !== name));
    }
  };
  const signOut = async () => { if (browserActive) await stopBrowser(); if (supabase) await supabase.auth.signOut(); setTab("home"); };
  const hour = String(clock.getHours()).padStart(2, "0"), minute = String(clock.getMinutes()).padStart(2, "0");

  if (!authReady) return <main className="desktop"><div className="auth-loading">LearningSpace wordt gestart…</div></main>;
  if (!supabase) return <main className="desktop"><div className="auth-loading">Accountconfiguratie ontbreekt. Stel VITE_SUPABASE_ANON_KEY in bij de deployment.</div></main>;
  if (!user) return <main className="desktop"><AuthPanel onDone={()=>{}}/></main>;

  return <main className="desktop">
    <header className="topbar">
      <button className="brand" onClick={() => setTab("home")}><span className="brand-icon"><Compass size={19}/></span><span>Learning<span>Space</span></span></button>
      <div className="top-center"><span className="live-dot"/><span>LEARNING BY JAKE</span></div>
      <div className="top-actions"><button className="icon-btn" title="Geschiedenis" onClick={()=>setShowHistory(!showHistory)}><History size={17}/></button><button className="profile" title={user.email}>{(user.email||"P")[0].toUpperCase()}</button><button className="icon-btn" title="Uitloggen" onClick={signOut}><LogOut size={17}/></button></div>
    </header>

    {showHistory && <aside className="history-panel"><div className="history-head"><b><History size={15}/> Browsegeschiedenis</b><button className="icon-btn" onClick={()=>setShowHistory(false)}><X size={15}/></button></div>{historyItems.length ? historyItems.map(item=><button className="history-item" key={item.id} onClick={()=>navigate(item.url)}><span>{item.page_title || item.url}</span><small>{new URL(item.url).hostname} · {new Date(item.visited_at).toLocaleString("nl-NL")}</small></button>) : <p>Nog geen browsegeschiedenis.</p>}</aside>}

    <section className="hero"><div className="hero-copy"><div className="eyebrow"><Sparkles size={13}/> YOUR SPACE ON THE WEB</div><h1>{hour}:{minute}<span className="time-dot">.</span></h1><p>{clock.toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} <span>·</span> Welkom terug.</p></div><div className="hero-orb"><div className="orb-ring ring-one"/><div className="orb-ring ring-two"/><div className="orb-core"><Globe2 size={31}/></div></div></section>

    <section className="search-wrap"><div className="searchbox"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Zoek een app of website..."/></div></section>

    {tab === "home" ? <div className="content">
      {groups.map(group => <section className="app-group" key={group}><div className="group-heading"><h2>{group}</h2><span>{apps.filter(a => a.group === group).length} apps</span></div><div className="app-grid">{filtered.filter(a => a.group === group).map(app => <AppTile key={app.name} app={app} onOpen={openApp} favorite={favorites.includes(app.name)} onFavorite={toggleFavorite}/>)}</div></section>)}
      {filtered.length === 0 && <div className="empty"><Search size={22}/><p>Geen apps gevonden voor “{query}”</p></div>}
      <section className="bottom-note"><ShieldCheck size={16}/><span>Je accountgeschiedenis is privé. Websites behouden hun eigen inlog- en beveiligingscontroles.</span></section>
    </div> : <section className="browser-shell">
      <div className="browser-tabs">{browserTabs.length ? browserTabs.map(tabItem => <button key={tabItem.id} className={`tab-active ${activeBrowserTabId === tabItem.id ? "selected" : ""}`} onClick={() => switchBrowserTab(tabItem.id)}><Globe2 size={14}/><span>{tabItem.label}</span></button>) : <div className="tab-active"><Globe2 size={14}/><span>{activeApp?.name || "Nieuwe pagina"}</span></div>}<button className="new-tab" onClick={newBrowserTab}><Plus size={16}/></button><div className="tab-spacer"/><button className="icon-btn" onClick={() => setShowInfo(!showInfo)}><ShieldCheck size={16}/></button></div>
      <div className="browser-brandline">LEARNING BY JAKE <span>·</span> {activeApp?.name || (activeUrl ? new URL(activeUrl).hostname : "LEARNINGSPACE BROWSER")}</div>
      <div className="browser-toolbar"><button className="icon-btn" onClick={() => setTab("home")}><Home size={16}/></button><button className="icon-btn" onClick={() => browserAction("back")}><ArrowLeft size={16}/></button><button className="icon-btn" onClick={() => browserAction("forward")}><ArrowRight size={16}/></button><button className="icon-btn" onClick={() => browserAction("reload")}><Activity size={15}/></button><form className="addressbar" onSubmit={e => {e.preventDefault();navigate(address);}}><LockKeyhole size={13}/><input value={address} onChange={e => setAddress(e.target.value)} placeholder="Zoek of typ een webadres"/><button type="submit"><ArrowRight size={15}/></button></form><button className="icon-btn" onClick={() => setShowInfo(!showInfo)}><MoreHorizontal size={17}/></button>{browserActive && <button className="stop-browser" onClick={() => stopBrowser()}>Browser stoppen</button>}</div>
      {showInfo && <div className="security-pop"><ShieldCheck size={17}/><div><b>LearningSpace workspace</b><p>Je browsegeschiedenis wordt aan je account gekoppeld. Blijvende website-logins vereisen nog een versleuteld, persoonlijk browserprofiel op de browser-worker.</p></div></div>}
      <div className="browser-stage">{browserActive && browserToken ? <iframe className="remote-browser" title="LearningSpace tijdelijke browser" src={`/remote/${browserToken}/viewer.html`} allow="clipboard-read; clipboard-write" /> : <div className="stage-card"><div className="stage-icon"><Globe2 size={27}/></div><h2>{activeApp ? activeApp.name : "Jouw browser, jouw ruimte."}</h2><p>Start een tijdelijke Chromium-browser in je eigen Codespace. Je websitecookies blijven alleen bestaan zolang deze browsersessie open is; bij afsluiten wordt het tijdelijke profiel gewist. Sommige websites blokkeren externe browsers of ingebedde weergave.</p><div className="stage-actions"><button className="primary-btn" onClick={startBrowser} disabled={browserBusy}><Globe2 size={15}/> {browserBusy ? "Browser starten..." : "Start tijdelijke browser"}</button><button className="secondary-btn" onClick={() => setTab("home")}><Home size={15}/> Terug naar start</button></div>{browserError && <p className="browser-error">{browserError}</p>}<div className="stage-foot"><ShieldCheck size={14}/> Cookies en sessies worden gewist als je LearningSpace afsluit</div></div>}</div>
    </section>}
    <footer className="footer"><span>© 2026 LearningSpace</span><span><span className="status-dot"/> ACCOUNT ACTIVE <i>·</i> PREVIEW 0.2</span><button onClick={() => setShowInfo(!showInfo)}><Settings size={14}/> Instellingen</button></footer>
  </main>;
}
