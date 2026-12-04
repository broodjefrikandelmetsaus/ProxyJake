import { useMemo, useState } from "react";
import {
  Activity, ArrowLeft, ArrowRight, Bell, Bookmark, CalendarDays, Check,
  ChevronDown, Clock3, Command, Compass, ExternalLink, FileText, Folder,
  Globe2, GraduationCap, Grid2X2, History, Home, LockKeyhole, Maximize2,
  Menu, MessageCircle, MoreHorizontal, Music2, Play, Plus, Search, Settings,
  ShieldCheck, Sparkles, Star, Video, X, Youtube
} from "lucide-react";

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
const quick = ["youtube.com", "spotify.com", "tiktok.com", "web.snapchat.com"];

function AppTile({ app, onOpen, favorite, onFavorite }) {
  return <button className="app-tile" onClick={() => onOpen(app)} title={app.desc}>
    <span className="tile-star" onClick={e => { e.stopPropagation(); onFavorite(app.name); }}><Star size={12} fill={favorite ? "currentColor" : "none"} /></span>
    <span className={`app-mark ${app.tone}`}>{app.mark}</span>
    <span className="app-name">{app.name}</span>
  </button>;
}

export default function App() {
  const [query, setQuery] = useState("");
  const [address, setAddress] = useState("");
  const [activeUrl, setActiveUrl] = useState("");
  const [activeApp, setActiveApp] = useState(null);
  const [favorites, setFavorites] = useState(["Somtoday", "Google Classroom", "ChatGPT", "YouTube"]);
  const [tab, setTab] = useState("home");
  const [showInfo, setShowInfo] = useState(false);
  const [clock] = useState(() => new Date());

  const filtered = useMemo(() => apps.filter(a => (a.name + " " + a.group).toLowerCase().includes(query.toLowerCase())), [query]);
  const openApp = app => {
    setActiveApp(app); setActiveUrl(app.url); setAddress(app.url.replace(/^https?:\/\//, "")); setTab("browser");
  };
  const navigate = value => {
    const raw = value.trim(); if (!raw) return;
    const url = /^https?:\/\//i.test(raw) ? raw : raw.includes(".") && !raw.includes(" ") ? "https://" + raw : "https://www.google.com/search?q=" + encodeURIComponent(raw);
    setActiveUrl(url); setAddress(url.replace(/^https?:\/\//, "")); setActiveApp(apps.find(a => url.includes(new URL(a.url).hostname)) || null); setTab("browser");
  };
  const toggleFavorite = name => setFavorites(v => v.includes(name) ? v.filter(x => x !== name) : [...v, name]);
  const hour = String(clock.getHours()).padStart(2, "0"), minute = String(clock.getMinutes()).padStart(2, "0");

  return <main className="desktop">
    <header className="topbar">
      <button className="brand" onClick={() => setTab("home")}><span className="brand-icon"><Compass size={19}/></span><span>proxy<span>jake</span></span></button>
      <div className="top-center"><span className="live-dot"/><span>YOUR WEB WORKSPACE</span></div>
      <div className="top-actions"><button className="icon-btn" title="Meldingen"><Bell size={17}/></button><button className="profile" title="Profiel">J</button></div>
    </header>

    <section className="hero">
      <div className="hero-copy"><div className="eyebrow"><Sparkles size={13}/> YOUR SPACE ON THE WEB</div>
        <h1>{hour}:{minute}<span className="time-dot">.</span></h1>
        <p>{clock.toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} <span>·</span> Welkom terug.</p>
      </div>
      <div className="hero-orb"><div className="orb-ring ring-one"/><div className="orb-ring ring-two"/><div className="orb-core"><Globe2 size={31}/></div></div>
    </section>

    <section className="search-wrap">
      <div className="searchbox"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Zoek een app of website..." /><kbd>⌘ K</kbd></div>
    </section>

    {tab === "home" ? <div className="content">
      {groups.map(group => <section className="app-group" key={group}><div className="group-heading"><h2>{group}</h2><span>{apps.filter(a => a.group === group).length} apps</span></div><div className="app-grid">{filtered.filter(a => a.group === group).map(app => <AppTile key={app.name} app={app} onOpen={openApp} favorite={favorites.includes(app.name)} onFavorite={toggleFavorite}/>)}</div></section>)}
      {filtered.length === 0 && <div className="empty"><Search size={22}/><p>Geen apps gevonden voor “{query}”</p></div>}
      <section className="bottom-note"><ShieldCheck size={16}/><span>ProxyJake houdt je workspace overzichtelijk. Websites blijven verantwoordelijk voor hun eigen inlog- en beveiligingscontroles.</span></section>
    </div> : <section className="browser-shell">
      <div className="browser-tabs"><div className="tab-active"><Globe2 size={14}/><span>{activeApp?.name || "Nieuwe pagina"}</span><button onClick={() => {setTab("home");setActiveApp(null);}}><X size={13}/></button></div><button className="new-tab" onClick={() => {setTab("home");setActiveApp(null);}}><Plus size={16}/></button><div className="tab-spacer"/><button className="icon-btn" onClick={() => setShowInfo(!showInfo)}><ShieldCheck size={16}/></button></div>
      <div className="browser-toolbar"><button className="icon-btn" onClick={() => setTab("home")}><Home size={16}/></button><button className="icon-btn" onClick={() => {}}><ArrowLeft size={16}/></button><button className="icon-btn" onClick={() => {}}><ArrowRight size={16}/></button><button className="icon-btn" onClick={() => setActiveUrl(activeUrl)}><Activity size={15}/></button><form className="addressbar" onSubmit={e => {e.preventDefault();navigate(address);}}><LockKeyhole size={13}/><input value={address} onChange={e => setAddress(e.target.value)} placeholder="Zoek of typ een webadres"/><button type="submit"><ArrowRight size={15}/></button></form><button className="icon-btn" onClick={() => setShowInfo(!showInfo)}><MoreHorizontal size={17}/></button></div>
      {showInfo && <div className="security-pop"><ShieldCheck size={17}/><div><b>ProxyJake workspace</b><p>Dit is de browserinterface. De daadwerkelijke externe browserstream en geïsoleerde sessies worden in de backend gekoppeld.</p></div></div>}
      <div className="browser-stage"><div className="stage-card"><div className="stage-icon"><Globe2 size={27}/></div><h2>{activeApp ? activeApp.name : "Jouw browser, jouw ruimte."}</h2><p>De browserinterface staat klaar. Voor externe websites is een beveiligde browserstream-backend nodig. Sommige diensten staan weergave in een ingebed venster niet toe; ProxyJake toont dan een duidelijke melding in plaats van een vastgelopen laadscherm.</p><div className="stage-actions"><button className="primary-btn" onClick={() => setTab("home")}><Home size={15}/> Terug naar start</button>{activeUrl && <a href={activeUrl} target="_blank" rel="noreferrer"><ExternalLink size={14}/> Open extern</a>}</div><div className="stage-foot"><ShieldCheck size={14}/> Geen wachtwoorden delen met onbekende websites</div></div></div>
    </section>}

    <footer className="footer"><span>© 2026 ProxyJake</span><span><span className="status-dot"/> ALL SYSTEMS READY <i>·</i> PREVIEW 0.1</span><button onClick={() => setShowInfo(!showInfo)}><Settings size={14}/> Instellingen</button></footer>
  </main>;
}