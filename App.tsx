import { useEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, Check, ChevronLeft, ChevronRight, Clapperboard, Clock3, ExternalLink, Film as FilmIcon, Heart, Info, Play, Search, ShieldCheck, Sparkles, X } from 'lucide-react';
import { searchArchive } from './archive';
import type { Film, ProgressRecord } from './types';

const read = <T,>(key: string, fallback: T): T => { try { const value = localStorage.getItem(key); return value ? JSON.parse(value) as T : fallback; } catch { return fallback; } };
const write = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* device storage may be full */ } };

export default function App() {
  const [films, setFilms] = useState<Film[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Film | null>(null);
  const [playing, setPlaying] = useState<Film | null>(null);
  const [playbackError, setPlaybackError] = useState(false);
  const [saved, setSaved] = useState<Film[]>(() => read('reelroom-watchlist', []));
  const [progress, setProgress] = useState<ProgressRecord[]>(() => read('reelroom-progress', []));
  const [history, setHistory] = useState<Film[]>(() => read('reelroom-history', []));
  const [activeTab, setActiveTab] = useState<'discover'|'watchlist'|'continue'|'history'>('discover');
  const [showInfo, setShowInfo] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const featured = films[0];

  useEffect(() => { void load(''); }, []);
  useEffect(() => { if (!query.trim()) return; const timer = window.setTimeout(() => { setActiveTab('discover'); void load(query); }, 550); return () => window.clearTimeout(timer); }, [query]);
  useEffect(() => write('reelroom-watchlist', saved), [saved]);
  useEffect(() => write('reelroom-progress', progress), [progress]);
  useEffect(() => write('reelroom-history', history), [history]);

  async function load(term: string) {
    setLoading(true); setError('');
    try { const found = await searchArchive(term); setFilms(found); if (!found.length) setError('No titles passed the current checks. Try another search.'); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not contact the film archive.'); }
    finally { setLoading(false); }
  }
  const visibleFilms = useMemo(() => activeTab === 'watchlist' ? saved : activeTab === 'continue' ? progress.map(p => p.film) : activeTab === 'history' ? history : films, [activeTab, films, saved, progress, history]);
  const toggleSaved = (film: Film) => setSaved(old => old.some(item => item.id === film.id) ? old.filter(item => item.id !== film.id) : [film, ...old]);
  const startFilm = (film: Film) => { setSelected(null); setPlaybackError(false); setPlaying(film); setHistory(old => [film, ...old.filter(item => item.id !== film.id)].slice(0, 100)); };
  const saveProgress = () => {
    const video = videoRef.current; if (!video || !playing || !Number.isFinite(video.duration)) return;
    setProgress(old => [{ film: playing, seconds: video.currentTime, duration: video.duration, updatedAt: Date.now() }, ...old.filter(p => p.film.id !== playing.id)].slice(0, 100));
  };
  const resume = (film: Film) => { const item = progress.find(p => p.film.id === film.id); startFilm(film); setTimeout(() => { if (videoRef.current && item) videoRef.current.currentTime = item.seconds; }, 500); };
  const onSearch = (e: React.FormEvent) => { e.preventDefault(); setActiveTab('discover'); void load(query); };

  return <div className="app-shell">
    <header className="topbar">
      <button className="brand" onClick={() => { setActiveTab('discover'); setQuery(''); void load(''); }} aria-label="Reelroom home"><span className="brand-mark"><Play size={17} fill="currentColor"/></span><span>reelroom</span></button>
      <nav className="desktop-nav"><button className={activeTab==='discover'?'active':''} onClick={()=>setActiveTab('discover')}>Discover</button><button className={activeTab==='watchlist'?'active':''} onClick={()=>setActiveTab('watchlist')}>My List</button><button className={activeTab==='continue'?'active':''} onClick={()=>setActiveTab('continue')}>Continue Watching</button><button className={activeTab==='history'?'active':''} onClick={()=>setActiveTab('history')}>History</button></nav>
      <form className="searchbox" onSubmit={onSearch}><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search films" aria-label="Search films"/><button type="submit">Search</button></form>
    </header>

    {activeTab==='discover' && featured && <section className="hero" style={{backgroundImage:`linear-gradient(90deg, #090a0f 0%, rgba(9,10,15,.86) 38%, rgba(9,10,15,.12) 100%), linear-gradient(0deg,#090a0f 0%,transparent 55%), url(${featured.poster})`}}>
      <div className="hero-content"><div className="eyebrow"><Sparkles size={14}/> OPEN-CATALOG SPOTLIGHT</div><h1>{featured.title}</h1><div className="hero-meta"><span>{featured.year || 'Classic cinema'}</span><span className="dot"/><span>Internet Archive</span><span className="license-chip"><ShieldCheck size={12}/> Licence declared</span></div><p>{featured.description || 'A film available through the Internet Archive. Open its details to review the source and declared rights.'}</p><div className="hero-actions"><button className="primary-btn" onClick={()=>startFilm(featured)}><Play size={17} fill="currentColor"/> Play film</button><button className="secondary-btn" onClick={()=>setSelected(featured)}><Info size={17}/> More info</button></div></div>
      <div className="hero-note">Only titles with an openly licensed or public-domain declaration and a compatible MP4 file are listed.</div>
    </section>}

    <main className="main-content">
      <div className="mobile-tabs"><button className={activeTab==='discover'?'active':''} onClick={()=>setActiveTab('discover')}>Discover</button><button className={activeTab==='watchlist'?'active':''} onClick={()=>setActiveTab('watchlist')}>My List</button><button className={activeTab==='continue'?'active':''} onClick={()=>setActiveTab('continue')}>Continue</button><button className={activeTab==='history'?'active':''} onClick={()=>setActiveTab('history')}>History</button></div>
      <div className="section-heading"><div><span className="eyebrow">YOUR CINEMA</span><h2>{activeTab==='watchlist'?'My watchlist':activeTab==='continue'?'Continue watching':activeTab==='history'?'Recently watched':query?`Results for “${query}”`:'Explore free cinema'}</h2><p>{activeTab==='discover'?'Discover films with a declared open licence and a playable MP4 file.':'Your personal collection stays on this device.'}</p></div><div className="heading-actions"><span className="count-label">{visibleFilms.length} TITLES</span><button className="round-btn" onClick={()=>void load(query)} title="Refresh catalogue"><Sparkles size={16}/></button></div></div>
      {loading && <div className="loading-state"><div className="spinner"/><span>Checking film records and playable files…</span></div>}
      {!loading && visibleFilms.length===0 && <div className="empty-state"><FilmIcon size={30}/><h3>{activeTab==='watchlist'?'Your watchlist is empty':activeTab==='continue'?'Nothing to resume yet':activeTab==='history'?'No viewing history yet':'No verified titles found'}</h3><p>{activeTab==='discover' ? (error || 'Try another search or refresh the catalogue.') : 'Films you save or watch will appear here.'}</p><button className="secondary-btn" onClick={()=>{setActiveTab('discover');setQuery('');void load('');}}>Browse archive</button></div>}
      {!loading && (activeTab !== 'discover' || !error) && visibleFilms.length>0 && <div className="film-grid">{visibleFilms.map(film=><article className="film-card" key={film.id}><button className="poster-button" onClick={()=>setSelected(film)}><img src={film.poster} alt={`${film.title} poster`} loading="lazy" onError={e=>{(e.currentTarget as HTMLImageElement).style.opacity='0.15';}}/><span className="poster-play"><Play size={20} fill="currentColor"/></span><span className="poster-tag">OPEN SOURCE</span></button><div className="film-card-info"><button className="film-title" onClick={()=>setSelected(film)}>{film.title}</button><div className="film-subline">{film.year || 'Year unknown'} <span>·</span> {film.creator || 'Unknown creator'}</div><div className="card-actions"><button onClick={()=>activeTab==='continue'?resume(film):startFilm(film)}><Play size={14} fill="currentColor"/> {activeTab==='continue'?'Resume':'Play'}</button><button className={saved.some(item => item.id === film.id)?'is-saved':''} onClick={()=>toggleSaved(film)} aria-label="Add to watchlist"><Bookmark size={15} fill={saved.some(item => item.id === film.id)?'currentColor':'none'}/></button></div></div></article>)}</div>}
      {activeTab==='discover' && <div className="provider-callout"><div className="provider-icon"><Clapperboard size={21}/></div><div><strong>Looking for more modern films and series?</strong><p>Plex offers a separate free, ad-supported catalogue in many countries. Playback stays on Plex's own service.</p></div><a href="https://watch.plex.tv/" target="_blank" rel="noreferrer">Explore Plex <ExternalLink size={14}/></a></div>}
    </main>

    <footer><span>REELROOM <span className="footer-dot">•</span> PERSONAL CINEMA</span><button onClick={()=>setShowInfo(true)}>About sources & licensing</button><span>Made for your iPhone</span></footer>

    {selected && <div className="modal-backdrop" onClick={()=>setSelected(null)}><section className="details-modal" onClick={e=>e.stopPropagation()}><button className="close-btn" onClick={()=>setSelected(null)}><X/></button><div className="details-poster"><img src={selected.poster} alt=""/></div><div className="details-copy"><div className="eyebrow">INTERNET ARCHIVE · OPEN RIGHTS DECLARED</div><h2>{selected.title}</h2><div className="hero-meta"><span>{selected.year||'Year unknown'}</span><span className="dot"/><span>{selected.creator||'Unknown creator'}</span></div><p>{selected.description||'No description supplied by the archive.'}</p><div className="rights-box"><ShieldCheck size={17}/><div><strong>Rights declaration found</strong><small>{selected.licenseUrl || selected.rights}</small><small>Archive metadata is supplied by uploaders and is not independently guaranteed. Check the source record before relying on the licence.</small></div></div><div className="hero-actions"><button className="primary-btn" onClick={()=>startFilm(selected)}><Play size={16} fill="currentColor"/> Play</button><button className="secondary-btn" onClick={()=>toggleSaved(selected)}><Bookmark size={16}/> {saved.some(item => item.id === selected.id)?'Saved':'My List'}</button><a className="secondary-btn" href={selected.detailUrl} target="_blank" rel="noreferrer">Source <ExternalLink size={14}/></a></div></div></section></div>}

    {playing && <div className="player-overlay"><div className="player-top"><button onClick={()=>{saveProgress();setPlaying(null);}}><ChevronLeft/> Back to Reelroom</button><span>{playing.title}</span><button onClick={()=>{saveProgress();setPlaying(null);}}><X/></button></div><div className="player-stage"><video ref={videoRef} src={playing.mp4Url} controls playsInline autoPlay preload="metadata" onError={()=>setPlaybackError(true)} onTimeUpdate={()=>{const v=videoRef.current;if(v && Math.floor(v.currentTime)%15===0) saveProgress();}} onPause={saveProgress} onEnded={()=>{saveProgress();}}></video>{playbackError && <div className="playback-fallback"><strong>This file could not be played in this browser.</strong><span>Try the Internet Archive's official player or original record.</span><a href={playing.embedUrl} target="_blank" rel="noreferrer">Open official player <ExternalLink size={13}/></a></div>}<div className="player-source"><span><ShieldCheck size={14}/> Source: Internet Archive</span><a href={playing.detailUrl} target="_blank" rel="noreferrer">Open original record <ExternalLink size={13}/></a></div></div></div>}

    {showInfo && <div className="modal-backdrop" onClick={()=>setShowInfo(false)}><section className="info-modal" onClick={e=>e.stopPropagation()}><button className="close-btn" onClick={()=>setShowInfo(false)}><X/></button><div className="eyebrow">TRANSPARENCY FIRST</div><h2>About Reelroom</h2><p>Reelroom searches Internet Archive for movie items that declare an open licence or public-domain status and contain an MP4 file identified as MPEG-4/H.264. This is a technical screening step, not a legal certification.</p><p>Internet Archive warns that rights information varies by film and uploader declarations may not be accurate. Check each original record and its licence. The app does not host or download films.</p><p>Some services, including Plex, are offered as external links because their catalogues and playback are controlled by their own providers.</p><a className="text-link" href="https://archivesupport.zendesk.com/hc/en-us/articles/360017808151-Movies-and-Videos-A-Basic-Guide" target="_blank" rel="noreferrer">Internet Archive rights and playback guidance <ExternalLink size={13}/></a></section></div>}
  </div>;
}
