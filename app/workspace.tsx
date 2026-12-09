"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "../lib/supabase/client";
import { addApplication, deleteApplication, fetchApplications, updateApplication, updateApplicationStatus } from "../lib/applications";
import type { Application, ApplicationStatus } from "../lib/types";

type Status = ApplicationStatus;
type Page = "dashboard" | "applications" | "kanban" | "resumes" | "ai-matcher";

const statuses: Status[] = ["Wishlist", "Applied", "Assessment", "Interview", "Offer", "Rejected"];
const colors: Record<Status, string> = { Wishlist: "gray", Applied: "blue", Assessment: "amber", Interview: "violet", Offer: "green", Rejected: "red" };
const nav: { id: Page; label: string; icon: string }[] = [
  { id: "dashboard", label: "Overview", icon: "◫" }, { id: "applications", label: "Applications", icon: "▤" },
  { id: "kanban", label: "Board view", icon: "▦" }, { id: "resumes", label: "Resumes", icon: "▧" }, { id: "ai-matcher", label: "AI job matcher", icon: "✳" },
];
const initials = (name: string) => name.slice(0, 1).toUpperCase();

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const paths: Record<string, React.ReactNode> = {
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>, plus: <><path d="M12 5v14M5 12h14"/></>, bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>, arrow: <><path d="M7 17 17 7M7 7h10v10"/></>, chevron: <path d="m9 18 6-6-6-6"/>, calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></>, dots: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>, upload: <><path d="M12 16V4m-4 4 4-4 4 4"/><path d="M20 16v4H4v-4"/></>, trash: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6"/></>, close: <><path d="m18 6-12 12M6 6l12 12"/></>, filter: <><path d="M4 6h16M7 12h10m-7 6h4"/></>, check: <path d="m5 12 4 4L19 6"/>, briefcase: <><rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3m-13 5h18m-11 0v2h4v-2"/></>
  };
  return <svg {...common}>{paths[name] || <circle cx="12" cy="12" r="9"/>}</svg>;
}

export function Workspace({ initialPage }: { initialPage: Page }) {
  const router = useRouter();
  const [page, setPage] = useState<Page>(initialPage);
  const [apps, setApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [dataError, setDataError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [companyFilter, setCompanyFilter] = useState("All companies");
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Application | null>(null);
  const [detail, setDetail] = useState<Application | null>(null);
  const [toast, setToast] = useState("");
  const [resumes, setResumes] = useState<{ name: string; date: string; size: string }[]>([]);
  const [resumesLoaded, setResumesLoaded] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let supabase: ReturnType<typeof createClient>;
    try { supabase = createClient(); }
    catch (error) {
      setDataError(error instanceof Error ? error.message : "Supabase configuration is missing.");
      setLoading(false);
      return () => { active = false; };
    }
    const loadUserApplications = async (id: string) => {
      setLoading(true);
      setDataError("");
      try {
        const records = await fetchApplications(supabase, id);
        if (active) setApps(records);
      } catch (error) {
        if (active) setDataError(error instanceof Error ? error.message : "Could not load applications.");
      } finally {
        if (active) setLoading(false);
      }
    };
    supabase.auth.getUser().then(({ data, error }) => {
      if (!active) return;
      if (error) setDataError(error.message);
      const user = data.user;
      setUserId(user?.id ?? null);
      setUserEmail(user?.email ?? null);
      if (user) void loadUserApplications(user.id);
      else { setApps([]); setLoading(false); }
    }).catch(error => {
      if (active) { setDataError(error instanceof Error ? error.message : "Could not verify your session."); setLoading(false); }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const user = session?.user;
      setUserId(user?.id ?? null);
      setUserEmail(user?.email ?? null);
      if (user) void loadUserApplications(user.id);
      else { setApps([]); setLoading(false); }
    });
    try { const files = localStorage.getItem("applyflow-resumes"); if (files) setResumes(JSON.parse(files)); } catch { /* resume demo storage is independent */ }
    finally { setResumesLoaded(true); }
    return () => { active = false; subscription.unsubscribe(); };
  }, []);
  useEffect(() => { if (resumesLoaded && typeof window !== "undefined") localStorage.setItem("applyflow-resumes", JSON.stringify(resumes)); }, [resumes, resumesLoaded]);
  useEffect(() => { if (toast) { const timer = setTimeout(() => setToast(""), 2600); return () => clearTimeout(timer); } }, [toast]);

  const filtered = useMemo(() => apps.filter(a => `${a.company} ${a.role} ${a.location}`.toLowerCase().includes(query.toLowerCase()) && (statusFilter === "All statuses" || a.status === statusFilter) && (companyFilter === "All companies" || a.company === companyFilter)).sort((a,b) => b.date.localeCompare(a.date)), [apps, query, statusFilter, companyFilter]);
  const counts = useMemo(() => statuses.reduce((acc, status) => { acc[status] = apps.filter(a => a.status === status).length; return acc; }, {} as Record<Status, number>), [apps]);

  async function saveApp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId) { setDataError("Sign in with Supabase before adding applications."); return; }
    const form = new FormData(event.currentTarget);
    const values = { company: String(form.get("company") ?? "").trim(), role: String(form.get("role") ?? "").trim(), location: String(form.get("location") ?? "").trim(), salary: String(form.get("salary") ?? "").trim(), date: String(form.get("date") ?? ""), status: form.get("status") as Status, note: String(form.get("note") ?? ""), description: String(form.get("description") ?? ""), interview: String(form.get("interview") ?? ""), url: String(form.get("url") ?? "").trim() };
    if (!values.company || !values.role || !values.date) { setDataError("Company, job title, and application date are required."); return; }
    if (values.url && !/^https?:\/\//i.test(values.url)) { setDataError("Job link must start with http:// or https://."); return; }
    setDataError("");
    try {
      const supabase = createClient();
      const saved = editing ? await updateApplication(supabase, userId, editing.id, values) : await addApplication(supabase, userId, values);
      setApps(prev => editing ? prev.map(a => a.id === saved.id ? saved : a) : [saved, ...prev]);
      setModal(false); setEditing(null); setToast(editing ? "Application updated" : "Application added");
    } catch (error) { setDataError(error instanceof Error ? error.message : "Could not save this application."); }
  }
  function openEditor(app?: Application) { setEditing(app || null); setModal(true); }
  async function removeApp(app: Application) {
    if (!userId || !confirm(`Delete your ${app.company} application?`)) return;
    try { await deleteApplication(createClient(), userId, app.id); setApps(prev => prev.filter(a => a.id !== app.id)); setDetail(null); setToast("Application deleted"); setDataError(""); }
    catch (error) { setDataError(error instanceof Error ? error.message : "Could not delete this application."); }
  }
  async function changeStatus(id: string, status: Status) {
    if (!userId) { setDataError("Sign in with Supabase before changing application status."); return; }
    const previous = apps.find(app => app.id === id);
    if (!previous || previous.status === status) return;
    try {
      const saved = await updateApplicationStatus(createClient(), userId, id, status);
      setApps(current => current.map(app => app.id === id ? saved : app));
      setDetail(current => current?.id === id ? saved : current);
      setDataError(""); setToast("Status updated");
    } catch (error) { setDataError(error instanceof Error ? error.message : "Could not update status."); }
  }

  const titles: Record<Page, [string,string]> = { dashboard: ["Overview", "Here’s what’s happening with your job search."], applications: ["Applications", "Keep every opportunity moving forward."], kanban: ["Board view", "See your job search at a glance."], resumes: ["Resumes", "Keep your materials ready for every opportunity."], "ai-matcher": ["AI job matcher", "See how your experience fits a role." ] };
  return <div className="shell">
    <aside className="sidebar">
      <Link href="/" className="brand"><span className="brand-mark"><span>↗</span></span><span>apply<span className="brand-light">flow</span></span></Link>
      <div className="workspace-switch"><div className="workspace-avatar">J</div><div className="workspace-meta"><strong>Jordan’s workspace</strong><span>Free plan</span></div><span className="switch-arrow">⌄</span></div>
      <div className="nav-caption">WORKSPACE</div>
      <nav className="main-nav">{nav.map(item => <button key={item.id} className={`nav-link ${page === item.id ? "active" : ""}`} onClick={() => setPage(item.id)}><span className="nav-icon">{item.icon}</span>{item.label}{item.id === "applications" && <span className="nav-count">{apps.length}</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="upgrade-card"><div className="upgrade-icon">✳</div><strong>Make your next move</strong><p>Small steps add up. Keep your momentum going.</p><button onClick={() => setPage("ai-matcher")}>Explore AI matcher <span>→</span></button></div><button className="profile" onClick={async()=>{if(userId){await createClient().auth.signOut();router.push("/login");}else router.push("/login");}}><div className="profile-pic">{userEmail?.slice(0,2).toUpperCase()||"?"}</div><div className="profile-meta"><strong>{userEmail||"Not signed in"}</strong><span>{userId?"Sign out":"Supabase session required"}</span></div><span className="profile-dots">···</span></button></div>
    </aside>
    <main className="main-area"><header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <strong>{titles[page][0]}</strong></div><div className="top-actions"><button className="icon-button search-shortcut" onClick={() => document.getElementById("app-search")?.focus()}><Icon name="search"/><span>Search</span><kbd>⌘ K</kbd></button><button className="icon-button bell-button" aria-label="Notifications" onClick={() => setToast("You’re all caught up") }><Icon name="bell"/><i/></button><div className="top-divider"/><button className="avatar-small" onClick={() => setToast("Signed in as Jordan Davis")}>JD</button></div></header>
      <div className="content"><div className="page-heading"><div><div className="eyebrow">TUESDAY, DECEMBER 9, 2026</div><h1>{page === "dashboard" ? "Good morning, Jordan" : titles[page][0]}</h1><p>{page === "dashboard" ? "A fresh week, a fresh start. Here’s your job search at a glance." : titles[page][1]}</p></div>{page !== "resumes" && page !== "ai-matcher" && <button className="primary-button" onClick={() => openEditor()}><Icon name="plus" size={17}/> Add application</button>}</div>
      {!userId && !loading && <div className="data-alert"><strong>Sign in required</strong><span>The current session is not authenticated. Use the sign in page to access your private applications.</span><button className="subtle-button" onClick={()=>router.push("/login")}>Go to sign in</button></div>}
      {dataError && <div role="alert" className="data-alert error"><strong>Couldn’t complete that request</strong><span>{dataError}</span><button className="alert-close" onClick={()=>setDataError("")}>Dismiss</button></div>}
      {loading ? <div className="loading"><span className="spinner"/> Loading your applications…</div> : userId && <>
        {page === "dashboard" && <Dashboard apps={apps} counts={counts} setPage={setPage}/>}
        {page === "applications" && <Applications apps={filtered} allApps={apps} query={query} setQuery={setQuery} statusFilter={statusFilter} setStatusFilter={setStatusFilter} companyFilter={companyFilter} setCompanyFilter={setCompanyFilter} openEditor={openEditor} onDetail={setDetail} onRemove={removeApp}/>}
        {page === "kanban" && <Kanban apps={apps} onStatus={changeStatus} setDetail={setDetail} setDragId={setDragId} dragId={dragId}/>}
        {page === "resumes" && <Resumes resumes={resumes} setResumes={setResumes} setToast={setToast}/>}
        {page === "ai-matcher" && <Matcher/>}
      </>}
      </div>
      <footer className="footer"><span>© 2026 ApplyFlow</span><div><button onClick={() => setToast("Help center coming soon")}>Help center</button><button onClick={() => setToast("You’re all caught up")}>What’s new <i/></button><span>Made for your next chapter <span className="heart">♥</span></span></div></footer>
    </main>
    {modal && <ApplicationModal item={editing} onClose={() => { setModal(false); setEditing(null); }} onSave={saveApp}/>}
    {detail && <Details app={detail} onClose={() => setDetail(null)} onEdit={() => { setDetail(null); openEditor(detail); }} onRemove={() => void removeApp(detail)} onStatus={(status) => void changeStatus(detail.id, status)}/>}
    {toast && <div className="toast"><span className="toast-check"><Icon name="check" size={14}/></span>{toast}</div>}
  </div>;
}

function Dashboard({ apps, counts, setPage }: { apps: Application[]; counts: Record<Status,number>; setPage:(p:Page)=>void }) {
  const applied = apps.filter(a => a.status !== "Wishlist").length; const interviews = counts.Interview; const offers = counts.Offer; const rejected = counts.Rejected;
  const stats = [{label:"Total applications",value:String(apps.length),change:"+12%",desc:"vs. last month",icon:"▤",tone:"blue"},{label:"Interviews",value:String(interviews),change:"+2",desc:"this month",icon:"◉",tone:"violet"},{label:"Offers received",value:String(offers),change:"+1",desc:"this month",icon:"✳",tone:"green"},{label:"Rejected",value:String(rejected),change:"−1",desc:"vs. last month",icon:"↘",tone:"rose"}];
  const next = apps.filter(a=>a.interview).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,2);
  return <>
    <div className="stats-grid">{stats.map(s=><div className="stat-card" key={s.label}><div className="stat-top"><span>{s.label}</span><span className={`stat-icon ${s.tone}`}>{s.icon}</span></div><div className="stat-value">{s.value}</div><div className="stat-foot"><span className="positive">{s.change}</span><span>{s.desc}</span><span className="stat-arrow"><Icon name="arrow" size={14}/></span></div></div>)}</div>
    <div className="dashboard-grid"><section className="panel activity-panel"><div className="panel-head"><div><h2>Application activity</h2><p>Your application momentum over time</p></div><span className="select-pill">Last 8 weeks</span></div><div className="chart-legend"><span><i className="legend-applied"/> Applications</span><span><i className="legend-interview"/> Interviews</span></div><ActivityChart apps={apps}/></section>
    <section className="panel status-panel"><div className="panel-head"><div><h2>Application status</h2><p>Where things stand right now</p></div><button className="more-button" aria-label="More options">···</button></div><StatusChart apps={apps}/><div className="status-legend">{statuses.map(s=><div key={s}><i className={`dot ${colors[s]}`}/><span>{s === "Assessment" ? "Assessment" : s}</span><b>{counts[s]}</b></div>)}</div></section></div>
    <div className="lower-grid"><section className="panel upcoming-panel"><div className="panel-head"><div><h2>Upcoming interviews</h2><p>Stay ready for what’s next</p></div><button className="text-link" onClick={()=>setPage("applications")}>View all <Icon name="chevron" size={14}/></button></div>{next.length ? <div className="interview-list">{next.map((a,i)=><div className="interview-row" key={a.id}><div className="date-box"><b>{i===0?"12":"15"}</b><span>DEC</span></div><div className="company-logo" style={{backgroundColor:a.color}}>{initials(a.company)}</div><div className="interview-info"><strong>{a.company}</strong><span>{a.role}</span></div><div className="interview-time"><span>{i===0?"10:30 AM":"2:00 PM"}</span><small>Interview</small></div><button className="row-more" onClick={()=>setPage("applications")}><Icon name="chevron" size={16}/></button></div>)}</div>:<Empty compact title="No interviews scheduled" text="They’ll show up here when you add one."/>}</section>
    <section className="panel recent-panel"><div className="panel-head"><div><h2>Recent applications</h2><p>Latest records from your tracker</p></div><button className="more-button" aria-label="More options">···</button></div><div className="activity-feed">{apps.slice(0,3).map((app,i)=><div className="feed-item" key={app.id}><span className={`feed-dot ${["blue","violet","green"][i]}`}>↗</span><div><strong>{app.company} · {app.role}</strong><span>{app.status}</span><small>{new Date(`${app.date}T12:00:00`).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})}</small></div></div>)}{apps.length===0&&<Empty compact title="No applications yet" text="Add your first role to start tracking progress."/>}</div></section></div>
    <div className="bottom-note"><span className="sparkle">✳</span><span><strong>You’re building great momentum.</strong> You’ve applied to {applied} roles so far — keep showing up for the opportunities you want.</span><button onClick={()=>setPage("applications")}>View applications <Icon name="arrow" size={14}/></button></div>
  </>;
}

function ActivityChart({apps}:{apps:Application[]}) { const now=new Date(); const start=new Date(now); start.setDate(start.getDate()-55); const weeks=Array.from({length:8},(_,i)=>({label:new Date(start.getTime()+i*7*86400000).toLocaleDateString("en-US",{month:"short",day:"numeric"}),applications:0,interviews:0})); for(const app of apps){const date=new Date(`${app.date}T12:00:00`);const index=Math.floor((date.getTime()-start.getTime())/(7*86400000));if(index>=0&&index<weeks.length){weeks[index].applications++;if(app.status==="Interview")weeks[index].interviews++;}} const max=Math.max(4,...weeks.map(w=>w.applications)); return <div className="chart-wrap"><div className="y-labels"><span>{max}</span><span>{Math.round(max*.75)}</span><span>{Math.round(max*.5)}</span><span>{Math.round(max*.25)}</span><span>0</span></div><div className="chart-main"><div className="chart-gridlines"><i/><i/><i/><i/><i/></div><div className="bar-area">{weeks.map((week,i)=><div className="bar-pair" key={i}><span title={`${week.applications} applications`} style={{height:`${Math.max(3,week.applications/max*160)}px`}}/><span title={`${week.interviews} interview status`} style={{height:`${Math.max(3,week.interviews/max*160)}px`}}/></div>)}</div><div className="x-labels">{weeks.map(week=><span key={week.label}>{week.label}</span>)}</div></div></div>; }
function StatusChart({apps}:{apps:Application[]}) { let offset=0; const total=Math.max(1,apps.length); const palette=["#8d82f6","#a9a3fa","#c7c3fb","#74c8a4","#edb968","#e7a2a4"]; return <div className="donut-area"><div className="donut" style={{background:`conic-gradient(${apps.length ? apps.map((a,i)=>{const start=offset/total*360; offset++; return `${palette[statuses.indexOf(a.status)]} ${start}deg ${offset/total*360}deg`}).join(",") : "#eee 0deg 360deg"})`}}><div className="donut-hole"><b>{apps.length}</b><span>total</span></div></div><div className="donut-caption">Applications tracked <span>↗</span></div></div>; }

function Applications({apps,allApps,query,setQuery,statusFilter,setStatusFilter,companyFilter,setCompanyFilter,openEditor,onDetail,onRemove}:{apps:Application[];allApps:Application[];query:string;setQuery:(s:string)=>void;statusFilter:string;setStatusFilter:(s:string)=>void;companyFilter:string;setCompanyFilter:(s:string)=>void;openEditor:(a?:Application)=>void;onDetail:(a:Application)=>void;onRemove:(a:Application)=>void}) {
  return <section className="panel applications-panel"><div className="applications-toolbar"><label className="search-input"><Icon name="search" size={16}/><input id="app-search" placeholder="Search companies, roles..." value={query} onChange={e=>setQuery(e.target.value)}/><kbd>⌘ K</kbd></label><label className="filter-select"><Icon name="filter" size={15}/><select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option>All statuses</option>{statuses.map(s=><option key={s}>{s}</option>)}</select></label><label className="filter-select"><select value={companyFilter} onChange={e=>setCompanyFilter(e.target.value)}><option>All companies</option>{[...new Set(allApps.map(a=>a.company))].sort().map(s=><option key={s}>{s}</option>)}</select></label><span className="result-count">{apps.length} applications</span></div><div className="table-scroll"><table><thead><tr><th>COMPANY & ROLE</th><th>LOCATION</th><th>SALARY</th><th>APPLIED</th><th>STATUS</th><th></th></tr></thead><tbody>{apps.map(a=><tr key={a.id}><td><button className="company-cell" onClick={()=>onDetail(a)}><span className="company-logo" style={{backgroundColor:a.color}}>{initials(a.company)}</span><span><strong>{a.company}</strong><small>{a.role}</small></span></button></td><td>{a.location}</td><td>{a.salary || "—"}</td><td>{new Date(`${a.date}T12:00:00`).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})}</td><td><span className={`status-badge ${colors[a.status]}`}><i/>{a.status}</span></td><td><div className="table-actions"><button aria-label="Edit" onClick={()=>openEditor(a)}>Edit</button><button aria-label="Delete" onClick={()=>onRemove(a)}><Icon name="trash" size={15}/></button></div></td></tr>)}</tbody></table>{apps.length===0&&<Empty title="No applications found" text="Try changing your search or filters."/>}</div><div className="table-footer"><span>Showing <strong>{apps.length ? 1 : 0}–{apps.length}</strong> of <strong>{allApps.length}</strong> applications</span><div><button disabled>Previous</button><button className="page-number">1</button><button disabled>Next</button></div></div></section>;
}

function Kanban({apps,onStatus,setDetail,setDragId,dragId}:{apps:Application[];onStatus:(id:string,status:Status)=>void;setDetail:(a:Application)=>void;setDragId:(s:string|null)=>void;dragId:string|null}) { return <div className="kanban-scroll"><div className="kanban-board">{statuses.map(status=>{const cards=apps.filter(a=>a.status===status);return <section className={`kanban-column ${dragId?"drag-active":""}`} key={status} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(dragId){onStatus(dragId,status);setDragId(null);}}}><div className="column-head"><span className={`column-dot ${colors[status]}`}/><strong>{status === "Assessment" ? "Online assessment" : status}</strong><span>{cards.length}</span><button onClick={()=>{setDragId(null);}}>···</button></div><div className="kanban-cards">{cards.map(a=><article className="kanban-card" key={a.id} draggable onDragStart={()=>setDragId(a.id)} onClick={()=>setDetail(a)}><div className="kanban-card-top"><span className="company-logo small-logo" style={{backgroundColor:a.color}}>{initials(a.company)}</span><button onClick={e=>{e.stopPropagation();setDetail(a);}}>···</button></div><h3>{a.role}</h3><div className="kanban-company">{a.company}</div><div className="kanban-card-foot"><span>◷ {new Date(`${a.date}T12:00:00`).toLocaleDateString("en-US",{month:"short",day:"numeric"})}</span></div></article>)}<button className="add-card" onClick={()=>document.querySelector<HTMLButtonElement>(".primary-button")?.click()}><Icon name="plus" size={15}/> Add card</button></div></section>})}</div></div>; }

function Resumes({resumes,setResumes,setToast}:{resumes:{name:string;date:string;size:string}[];setResumes:(f:(a:{name:string;date:string;size:string}[])=>{name:string;date:string;size:string}[])=>void;setToast:(s:string)=>void}) { const [drag,setDrag]=useState(false); function addFiles(files:FileList|null){if(!files?.length)return;const next=Array.from(files).map(f=>({name:f.name,date:new Date().toISOString().slice(0,10),size:f.size<1000000?`${Math.max(1,Math.round(f.size/1024))} KB`:`${(f.size/1000000).toFixed(1)} MB`}));setResumes(prev=>[...next,...prev]);setToast(`${next.length} resume${next.length>1?"s":""} added`)} return <div className="resume-layout"><section className="panel upload-panel"><div className="upload-icon"><Icon name="upload" size={21}/></div><h2>Upload a resume</h2><p>Keep your experience ready to go, wherever your search takes you.</p><label className={`dropzone ${drag?"dragging":""}`} onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);addFiles(e.dataTransfer.files)}}><input type="file" accept=".pdf,.doc,.docx" multiple onChange={e=>addFiles(e.target.files)}/><span className="dropzone-icon"><Icon name="upload" size={20}/></span><strong>Click to upload <span>or drag and drop</span></strong><small>PDF or DOCX (max. 10 MB)</small></label><div className="storage-note"><span>ⓘ</span> Files are stored in this browser for this demo. Supabase Storage can be connected later.</div></section><section className="panel resume-list-panel"><div className="panel-head"><div><h2>Your resumes</h2><p>{resumes.length} {resumes.length===1?"file":"files"} available</p></div><button className="subtle-button" onClick={()=>document.querySelector<HTMLInputElement>(".dropzone input")?.click()}><Icon name="plus" size={15}/> Add resume</button></div>{resumes.length?<div className="resume-list">{resumes.map((r,i)=><div className="resume-row" key={`${r.name}${i}`}><div className="pdf-icon">PDF</div><div className="resume-info"><strong>{r.name}</strong><span>Uploaded {new Date(`${r.date}T12:00:00`).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})} · {r.size}</span></div><span className="default-tag">Ready</span><button aria-label="Delete resume" className="delete-button" onClick={()=>{setResumes(prev=>prev.filter((_,j)=>j!==i));setToast("Resume removed")}}><Icon name="trash" size={16}/></button></div>)}</div>:<Empty title="Your resume library is empty" text="Upload a resume to keep your application materials organized."/>}</section></div>; }

function Matcher() { const [description,setDescription]=useState("");const [analyzed,setAnalyzed]=useState(false);return <div className="matcher-layout"><section className="panel matcher-input-panel"><div className="matcher-title"><div className="matcher-icon">✳</div><div><h2>Compare your resume to a role</h2><p>Paste a job description to see how your experience lines up.</p></div></div><label className="field-label" htmlFor="job-description">JOB DESCRIPTION</label><textarea id="job-description" placeholder="Paste the job description here…" value={description} onChange={e=>{setDescription(e.target.value);setAnalyzed(false)}}/><div className="matcher-foot"><span>{description.length} characters</span><button className="primary-button" disabled={description.trim().length<20} onClick={()=>setAnalyzed(true)}>✳ &nbsp; Analyze match</button></div><div className="mock-note"><span>ⓘ</span> <span><strong>Demo analysis</strong> — This is a sample UI. Connect an AI provider to analyze real job descriptions.</span></div></section>{analyzed?<section className="matcher-results"><div className="panel score-panel"><div className="score-circle"><span>82</span><small>% match</small></div><div><span className="result-kicker">MOCK ANALYSIS</span><h2>Strong alignment</h2><p>Your experience aligns with the role’s core product design requirements.</p></div><span className="demo-badge">Sample data</span></div><div className="panel skills-panel"><h2>Skills alignment</h2><p>Based on this sample analysis</p><div className="skills-columns"><div><h3><span className="skill-check">✓</span> Matching skills</h3>{["Product design","Figma","Design systems","User research","Prototyping"].map(s=><span className="skill-tag match" key={s}>{s}</span>)}</div><div><h3><span className="skill-miss">＋</span> Skills to highlight</h3>{["A/B testing","SQL analytics","Growth experiments"].map(s=><span className="skill-tag missing" key={s}>{s}</span>)}</div></div><div className="suggestion"><span>✳</span><p><strong>Suggestion</strong> Add a project that shows how you used experiments to improve conversion. It could help strengthen your application.</p></div></div></section>:<section className="panel matcher-empty"><div className="empty-illustration"><div className="empty-paper">▤</div><div className="empty-spark">✳</div></div><h2>Your next role could be a great fit</h2><p>Paste a job description above to get a clear view of where your experience shines.</p><div className="empty-step"><span>1</span> Paste a job description <Icon name="arrow" size={14}/><span>2</span> Explore your match</div></section>}</div>; }

function ApplicationModal({item,onClose,onSave}:{item:Application|null;onClose:()=>void;onSave:(e:FormEvent<HTMLFormElement>)=>void}) { return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><form className="modal" onSubmit={onSave}><div className="modal-head"><div><h2>{item?"Edit application":"Add an application"}</h2><p>Keep the details together as you move through the process.</p></div><button type="button" className="modal-close" onClick={onClose}><Icon name="close" size={18}/></button></div><div className="form-grid"><label>Company name<input name="company" required placeholder="e.g. Acme Inc." defaultValue={item?.company}/></label><label>Job title<input name="role" required placeholder="e.g. Product Designer" defaultValue={item?.role}/></label><label>Location<input name="location" placeholder="Remote or city" defaultValue={item?.location}/></label><label>Salary range<input name="salary" placeholder="$120k – $150k" defaultValue={item?.salary}/></label><label>Application date<input type="date" name="date" required defaultValue={item?.date || new Date().toISOString().slice(0,10)}/></label><label>Status<select name="status" defaultValue={item?.status || "Applied"}>{statuses.map(s=><option key={s}>{s}</option>)}</select></label><label className="full-field">Job link<input name="url" type="url" placeholder="https://" defaultValue={item?.url}/></label><label className="full-field">Job description<textarea name="description" placeholder="Paste the job description or key requirements…" defaultValue={item?.description}/></label><label className="full-field">Notes<textarea name="note" placeholder="Add anything you want to remember…" defaultValue={item?.note}/></label><p className="full-field schema-note">Interview dates are not stored because the current applications table does not have an interview date column.</p></div><div className="modal-actions"><button type="button" className="subtle-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button">{item?"Save changes":"Add application"}</button></div></form></div>; }

function Details({app,onClose,onEdit,onRemove,onStatus}:{app:Application;onClose:()=>void;onEdit:()=>void;onRemove:()=>void;onStatus:(s:Status)=>void}) { return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><aside className="details-panel"><div className="details-top"><span>APPLICATION DETAILS</span><button onClick={onClose} className="modal-close"><Icon name="close" size={18}/></button></div><div className="detail-company"><div className="company-logo big-logo" style={{backgroundColor:app.color}}>{initials(app.company)}</div><div><h2>{app.role}</h2><p>{app.company}</p></div></div><div className="detail-status"><span className={`status-badge ${colors[app.status]}`}><i/>{app.status}</span><select aria-label="Change status" value={app.status} onChange={e=>onStatus(e.target.value as Status)}>{statuses.map(s=><option key={s}>{s}</option>)}</select></div><div className="detail-fields">{[["Location",app.location],["Salary range",app.salary],["Applied",new Date(`${app.date}T12:00:00`).toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric"})],["Interview",app.interview||"Not scheduled"]].map(([k,v])=><div key={k}><span>{k}</span><strong>{v||"—"}</strong></div>)}</div>{app.url&&<a className="detail-link" href={app.url} target="_blank" rel="noreferrer">View job posting <Icon name="arrow" size={14}/></a>}<div className="detail-notes"><h3>Personal notes</h3><p>{app.note||"No notes yet. Add a note to keep important details close."}</p></div><div className="detail-actions"><button className="subtle-button" onClick={onRemove}><Icon name="trash" size={15}/> Delete</button><button className="primary-button" onClick={onEdit}>Edit application</button></div></aside></div>; }

function Empty({title,text,compact=false}:{title:string;text:string;compact?:boolean}) { return <div className={`empty-state ${compact?"compact":""}`}><span className="empty-icon">▤</span><strong>{title}</strong><span>{text}</span></div>; }
