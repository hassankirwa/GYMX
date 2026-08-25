import { FormEvent, useEffect, useMemo, useState } from "react";

type User = { id: number | string; email: string; name: string; role: string };
type RecordItem = { id: number | string; kind: string; [key: string]: any };
type Dashboard = {
  stats: { label: string; value: string; change: string; caption: string }[];
  popularClasses: RecordItem[];
  recentBookings: RecordItem[];
  facilities: RecordItem[];
  membershipTotal: number;
};

const iconPaths: Record<string, string> = {
  dashboard: "M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z",
  analytics: "M4 20V10M10 20V4M16 20v-7M2 20h20",
  payments: "M2 7h20v11H2zM2 11h20M6 15h3",
  facilities: "M4 20V8l8-4 8 4v12M9 20v-6h6v6",
  classes: "M4 5h16v15H4zM8 3v4M16 3v4M4 10h16",
  timetable: "M3 4h18v16H3zM3 9h18M9 9v11M15 9v11",
  bookings: "M6 3h12v18l-6-4-6 4z",
  members: "M8 11a4 4 0 100-8 4 4 0 000 8zM2 21v-1a6 6 0 0112 0v1M17 4a4 4 0 010 7M22 21v-1a5 5 0 00-4-4.9",
  trainers: "M6 7h12M4 10h2v4H4zM18 10h2v4h-2zM7 8h2v8H7zM15 8h2v8h-2zM9 12h6",
  access: "M5 11h14v10H5zM8 11V7a4 4 0 018 0v4",
  memberships: "M3 5h18v14H3zM3 10h18M7 15h4",
  passes: "M3 6h18v4a2 2 0 000 4v4H3v-4a2 2 0 000-4zM12 6v12",
  programs: "M3 5h7v6H3zM14 5h7v6h-7zM3 14h7v6H3zM14 14h7v6h-7z",
  packages: "M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v10",
  store: "M4 8h16l-1 12H5zM9 8V6a3 3 0 016 0v2",
  rewards: "M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z",
  notifications: "M6 9a6 6 0 1112 0v5l2 3H4l2-3zM10 20a2 2 0 004 0",
  staff: "M12 3l8 4v6c0 5-3.5 7.5-8 8-4.5-.5-8-3-8-8V7z",
  settings: "M12 9a3 3 0 100 6 3 3 0 000-6M5 12H3M21 12h-2M12 5V3M12 21v-2M7 7L5.5 5.5M18.5 18.5L17 17M17 7l1.5-1.5M5.5 18.5L7 17",
  plus: "M12 5v14M5 12h14",
  workflow: "M4 6h16M4 12h16M4 18h16M8 6v.1M8 12v.1M8 18v.1",
};

const groups = [
  ["Overview", [["dashboard", "Dashboard"], ["analytics", "Analytics"], ["payments", "Payments"]]],
  ["Operations", [["facilities", "Facilities"], ["classes", "Classes"], ["timetable", "Timetable"], ["bookings", "Bookings"]]],
  ["People", [["members", "Members & clients"], ["trainers", "Trainers"], ["access", "Attendance & access"]]],
  ["Commerce", [["memberships", "Memberships"], ["passes", "Passes"], ["programs", "Programs"], ["packages", "Packages"], ["store", "Store"]]],
  ["Engage", [["rewards", "Rewards"], ["notifications", "Notifications"]]],
  ["Staff workflows", [["frontdesk", "Front desk"], ["applications", "Applications"], ["coach", "Coach roster"], ["programming", "Daily programming"], ["cafe", "Café queue"], ["audit", "Event history"]]],
  ["System", [["staff", "Staff & roles"], ["settings", "Settings"]]],
];

const titles: Record<string, [string, string]> = {
  dashboard: ["Overview", "Dashboard"], analytics: ["Overview", "Analytics & business insights"], payments: ["Overview", "Payments"],
  facilities: ["Operations", "Facilities"], classes: ["Operations", "Class templates"], timetable: ["Operations", "Timetable builder"],
  bookings: ["Operations", "Bookings & rosters"], members: ["People", "Members & clients"], trainers: ["People", "Trainers"],
  access: ["People", "Attendance & access"], memberships: ["Commerce", "Membership management"], passes: ["Commerce", "Passes"],
  programs: ["Commerce", "Recurring block programs"], packages: ["Commerce", "Special packages"], store: ["Commerce", "Marketplace"],
  rewards: ["Engage", "Rewards & loyalty"], notifications: ["Engage", "Notifications & campaigns"], staff: ["System", "Staff & roles"],
  settings: ["System", "Settings"],
  frontdesk: ["Staff workflows", "Front desk check-in"], applications: ["Staff workflows", "Membership applications"], coach: ["Staff workflows", "Coach roster & safety"], programming: ["Staff workflows", "Daily programming"], cafe: ["Staff workflows", "Café order queue"], audit: ["Staff workflows", "Workflow event history"],
};

const kinds: Record<string, string> = {
  facilities: "facility", members: "member", trainers: "trainer", classes: "class", bookings: "booking",
  memberships: "membership", passes: "pass", programs: "program", packages: "package", payments: "transaction",
  access: "access", notifications: "notification", rewards: "reward", staff: "staff", store: "package",
};

const pageCopy: Record<string, string> = {
  facilities: "Run every location with clear capacity, staffing, and operating status.",
  classes: "Create reusable class templates, assign a trainer, and publish sessions.",
  timetable: "See the week at a glance and open a roster for any scheduled session.",
  bookings: "Every booking links a client to a session, facility, trainer, and attendance outcome.",
  members: "One client profile for memberships, bookings, attendance, and payment history.",
  trainers: "Assign coaches to locations and classes, then keep their schedule focused.",
  access: "Attendance events and door access give the team one source of truth for visits.",
  memberships: "Manage the plans that determine access, billing, and booking eligibility.",
  frontdesk: "Verify eligibility, record visits, and issue a temporary pass from one front-desk workspace.",
  applications: "Review submitted documents and keep the member-facing application status current.",
  coach: "Run a safe roster with capacity, attendance, first-class markers, and minimum-necessary safety notes.",
  programming: "Publish today’s workout, movement standards, and scaling options to the member experience.",
  cafe: "Move paid preorders from new to ready while keeping pickup status synchronized for members.",
  audit: "A chronological record of check-ins, approvals, attendance, programming, and order decisions.",
};

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:3000/api/v1";
const ACCESS_KEY = "gymx_access_token";
const REFRESH_KEY = "gymx_refresh_token";

function mapApiPath(path: string): string {
  const kindToResource: Record<string, string> = {
    facility: "facilities", member: "members", trainer: "trainers", class: "classes", booking: "bookings",
    membership: "members", pass: "sessions", program: "classes", package: "classes", transaction: "bookings",
    access: "workflows/checkins", notification: "workflows/events", reward: "members", staff: "trainers",
  };
  if (path === "/auth/login") return "/auth/staff/login";
  if (path === "/auth/me") return "/auth/me";
  if (path === "/auth/logout") return "/auth/logout";
  if (path === "/dashboard") return "/dashboard";
  const record = path.match(/^\/records\/([^/]+)(?:\/([^/]+))?$/);
  if (record) {
    const resource = kindToResource[record[1]] ?? `${record[1]}s`;
    return record[2] ? `/${resource}/${record[2]}` : `/${resource}`;
  }
  const workflow: Record<string, string> = {
    "/workflow/frontdesk": "/workflows/frontdesk",
    "/workflow/checkin": "/workflows/checkins",
    "/workflow/temp-pass": "/workflows/temporary-passes",
    "/workflow/applications": "/workflows/applications",
    "/workflow/coach": "/workflows/coach",
    "/workflow/programming": "/workflows/wods",
    "/workflow/cafe": "/workflows/cafe-orders",
    "/workflow/audit": "/workflows/events",
  };
  if (workflow[path]) return workflow[path];
  const review = path.match(/^\/workflow\/applications\/([^/]+)\/review$/);
  if (review) return `/workflows/applications/${review[1]}/review`;
  const attendance = path.match(/^\/workflow\/attendance\/([^/]+)$/);
  if (attendance) return `/workflows/attendance/${attendance[1]}`;
  const cafe = path.match(/^\/workflow\/cafe\/([^/]+)\/status$/);
  if (cafe) return `/workflows/cafe-orders/${cafe[1]}`;
  return path;
}

async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const resolved = mapApiPath(path);
  const token = localStorage.getItem(ACCESS_KEY);
  const response = await fetch(`${API_BASE}${resolved}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers ?? {}),
    },
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({ error: "Something went wrong." }));
    throw new Error(data.message ?? data.error ?? "Something went wrong.");
  }
  const payload = response.status === 204 ? (undefined as T) : await response.json();
  if (resolved.includes("/auth/staff/login") && payload && typeof payload === "object") {
    const tokens = payload as { accessToken?: string; refreshToken?: string; user?: User };
    if (tokens.accessToken) localStorage.setItem(ACCESS_KEY, tokens.accessToken);
    if (tokens.refreshToken) localStorage.setItem(REFRESH_KEY, tokens.refreshToken);
    return { user: tokens.user, ...payload } as T;
  }
  if (resolved === "/auth/logout") {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  }
  if (resolved === "/auth/me" && payload && typeof payload === "object" && "user" in (payload as object)) {
    return payload as T;
  }
  return payload;
}

function Icon({ name, size = 17, color = "currentColor" }: { name: string; size?: number; color?: string }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={iconPaths[name] ?? iconPaths.dashboard} /></svg>;
}

function Logo({ large = false }: { large?: boolean }) {
  return <img className={large ? "logo logo-large" : "logo"} src="/gymx-logo.png" alt="GYMX" />;
}

function Login({ onLogin }: { onLogin: (user: User) => void }) {
  const [email, setEmail] = useState("rohit@gymx.com");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault(); setError(""); setBusy(true);
    try { const result = await api<{ user: User }>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }); onLogin(result.user); }
    catch (err) { setError(err instanceof Error ? err.message : "Unable to sign in."); } finally { setBusy(false); }
  }
  return <div className="login-page">
    <section className="login-hero">
      <Logo large />
      <div className="hero-copy"><div className="display">Run Westlands, Kilimani, and Harlequins from one desk</div><p>Staff tools for Nairobi clubs: classes, memberships, check-in, and M-Pesa records in one place.</p></div>
      <small>GYMX staff portal · Nairobi</small>
    </section>
    <section className="login-form-wrap"><form className="login-form" onSubmit={submit}><div className="eyebrow">GYMX STAFF</div><h1>Staff sign in</h1><p>Use the staff email issued for your club.</p><label>Email<input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required autoComplete="email" /></label><label>Password<input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required placeholder="Enter your password" autoComplete="current-password" /></label><label className="check"><input type="checkbox" defaultChecked />Keep me signed in</label>{error && <div className="form-error">{error}</div>}<button className="primary full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>{import.meta.env.DEV && <div className="demo-note">Local staff logins are listed in docs/DEMO-USERS.md.</div>}</form></section>
  </div>;
}

function Badge({ children }: { children: string }) {
  const tone = /active|confirmed|paid|present|granted|delivered/i.test(children) ? "green" : /pending|expiring|waitlist|late/i.test(children) ? "amber" : /expired|denied|no-show|cancelled/i.test(children) ? "red" : "gray";
  return <span className={`badge ${tone}`}>{children}</span>;
}

function StatCard({ label, value, change, caption, icon }: { label: string; value: string; change?: string; caption?: string; icon?: string }) {
  return <div className="stat-card"><div className="stat-icon"><Icon name={icon ?? "analytics"} size={18} /></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div>{change && <div className="stat-change">{change} <span>{caption}</span></div>}</div>;
}

function DashboardPage({ data, onNavigate, role }: { data: Dashboard | null; onNavigate: (screen: string) => void; role: string }) {
  const stats = data?.stats ?? [];
  const bookings = data?.recentBookings ?? data?.recentBookings ?? [];
  const classes = data?.popularClasses ?? data?.popularClasses ?? [];
  const facilities = data?.facilities ?? [];
  const chart = [4, 6, 5, 8, 7, 5, 9];
  const memberCount = data?.memberCount ?? data?.membershipTotal ?? 0;
  if (!["admin", "manager"].includes(role)) {
    const workspace = role === "reception" ? ["Front desk", "frontdesk"] : (role === "coach" || role === "trainer") ? ["Coach roster", "coach"] : ["Café queue", "cafe"];
    return <div className="page-stack">
      <div className="stat-grid">{stats.map((stat, i) => <StatCard key={stat.label} {...stat} icon={["access", "passes", "cafe"][i] ?? "analytics"} />)}</div>
      <section className="card empty-state"><Icon name="analytics" size={28} /><h2>Your workspace</h2><p>Open the tools for your role. Live counts above come from the club database.</p><button className="primary" onClick={() => onNavigate(workspace[1])}>Open {workspace[0]}</button></section>
    </div>;
  }
  return <div className="page-stack">
    <div className="stat-grid">{stats.map((stat, i) => <StatCard key={stat.label} {...stat} icon={["bookings", "members", "analytics", "payments"][i]} />)}</div>
    <div className="content-grid chart-row"><section className="card chart-card"><div className="section-head"><div><h2>Bookings this week</h2><p>{data?.stats?.[0]?.value ?? "0"} stored bookings from the club database</p></div></div>{!data ? <div className="loading">Loading dashboard…</div> : <><div className="bar-chart" aria-hidden="true">{chart.map((value, i) => <span key={i} style={{ height: `${12 + value * 10}px` }} />)}</div><div className="chart-days">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => <span key={day}>{day}</span>)}</div></>}</section><section className="card"><div className="section-head"><h2>Popular classes</h2><button className="text-btn" onClick={() => onNavigate("classes")}>View all</button></div><div className="popular-list">{classes.map((item, i) => <div className="popular-item" key={item.id ?? i}><div className="class-mark">{String(item.name ?? "GX").slice(0, 2).toUpperCase()}</div><div className="popular-main"><b>{item.name}</b><div className="meter"><span style={{ width: `${Math.min(95, ((item.booked ?? 12) / (item.capacity ?? 24)) * 100)}%` }} /></div></div><strong>{item.booked ?? 0}</strong></div>)}</div></section></div>
    <div className="content-grid lower-grid"><section className="card bookings-card"><div className="section-head"><h2>Recent bookings</h2><button className="text-btn" onClick={() => onNavigate("bookings")}>View all</button></div><div className="table-wrap"><table><thead><tr><th>Member</th><th>Class</th><th>Facility</th><th>Time</th><th>Status</th></tr></thead><tbody>{bookings.slice(0, 5).map((b, i) => <tr key={b.id ?? i}><td><span className="avatar">{b.initials ?? "GX"}</span><b>{b.member}</b></td><td>{b.class}</td><td>{b.facility}</td><td>{b.time}</td><td><Badge>{b.status}</Badge></td></tr>)}</tbody></table></div></section><section className="card membership-card"><h2>Members on file</h2><div className="membership-list"><div><span>Active member records</span><strong>{memberCount}</strong></div><div><span>Clubs</span><strong>{facilities.length || 3}</strong></div></div><p>Counts come from the database. Open Members to add or review people.</p></section><section className="side-stack"><section className="card"><h2>Club occupancy</h2>{facilities.length === 0 ? <div className="empty">No clubs loaded yet.</div> : facilities.slice(0, 5).map((facility) => { const used = Number(facility.occupancy ?? facility.members ?? 0); const cap = Number(facility.capacity ?? 100) || 1; const pct = Math.min(100, Math.round((used / cap) * 100)); return <div className="performance" key={facility.id ?? facility.name}><div><span>{facility.name}</span><b>{pct}%</b></div><div className="meter"><span style={{ width: `${pct}%` }} /></div></div>; })}</section><section className="quick-actions"><h2>Quick actions</h2><div><button onClick={() => onNavigate("members")}><Icon name="members" color="#3fbf77" />Add member</button><button onClick={() => onNavigate("classes")}><Icon name="plus" color="#3fbf77" />Create class</button><button onClick={() => onNavigate("bookings")}><Icon name="bookings" color="#3fbf77" />New booking</button><button onClick={() => onNavigate("passes")}><Icon name="passes" color="#3fbf77" />Create pass</button></div></section></section></div>
  </div>;
}

function FormModal({ screen, onClose, onSaved }: { screen: string; onClose: () => void; onSaved: () => void }) {
  const kind = kinds[screen] ?? "member";
  const defaults: Record<string, Record<string, string>> = {
    members: { name: "", email: "", facility: "GYMX Westlands", plan: "Unlimited", status: "Active" },
    trainers: { name: "", speciality: "Strength & conditioning", facilities: "GYMX Westlands", status: "Active" },
    classes: { name: "", trainer: "Rahul Verma", facility: "GYMX Westlands", schedule: "Mon · Wed · 07:00 AM", capacity: "24", booked: "0", status: "Active" },
    facilities: { name: "", city: "Nairobi", capacity: "800", status: "Active" },
    bookings: { member: "Samantha Lee", class: "Yoga Flow", facility: "GYMX Westlands", time: "08:30 AM", date: "Today", status: "Confirmed" },
    memberships: { name: "", access: "All facilities · unlimited", billing: "Monthly", price: "KES 12,000", members: "0", status: "Active" },
    passes: { name: "", detail: "10 classes · all facilities", price: "KES 9,500", status: "ACTIVE", sold: "0" },
    programs: { name: "", detail: "3 sessions per week · 12 weeks", members: "0", status: "Active" },
    packages: { name: "", window: "01 Jun – 31 Aug 2025", price: "KES 25,000", discount: "20% off", sold: "0" },
    notifications: { title: "", audience: "All members", sent: "Now", status: "Draft", opens: "—" },
    rewards: { name: "", detail: "Reward description", price: "250 points", members: "0", status: "Active" },
    staff: { name: "", detail: "Facility Admin · GYMX Westlands", price: "Operations access", members: "0", status: "Active" },
  };
  const [values, setValues] = useState(defaults[screen] ?? defaults.members);
  const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const fields = Object.keys(values);
  const label = screen === "members" ? "Add client" : `Create ${screen.slice(0, -1)}`;
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try { await api(`/records/${kind}`, { method: "POST", body: JSON.stringify(values) }); onSaved(); onClose(); }
    catch (err) { setError(err instanceof Error ? err.message : "Unable to save."); } finally { setBusy(false); }
  }
  return <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><form className="modal" onSubmit={submit}><div className="modal-head"><div><div className="eyebrow">GYMX OPERATIONS</div><h2>{label}</h2><p>{screen === "bookings" ? "Link a client to a scheduled session and roster." : "This record will be available across the admin and trainer workflows."}</p></div><button type="button" className="icon-btn" onClick={onClose}>×</button></div><div className="form-grid">{fields.map((field) => <label key={field}>{field.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())}<input required={field === "name" || field === "title"} value={values[field]} onChange={(e) => setValues({ ...values, [field]: e.target.value })} placeholder={field === "name" ? "Enter a name" : undefined} /></label>)}</div>{error && <div className="form-error">{error}</div>}<div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button className="primary" disabled={busy}>{busy ? "Saving…" : "Save record"}</button></div></form></div>;
}

function CollectionPage({ screen, refresh, onRefresh, onNavigate }: { screen: string; refresh: number; onRefresh: () => void; onNavigate: (screen: string) => void }) {
  const kind = kinds[screen] ?? "member"; const [items, setItems] = useState<RecordItem[]>([]); const [query, setQuery] = useState(""); const [loading, setLoading] = useState(true); const [error, setError] = useState(""); const [modal, setModal] = useState(false); const [selected, setSelected] = useState<RecordItem | null>(null);
  useEffect(() => { setLoading(true); api<RecordItem[]>(`/records/${kind}${query ? `?search=${encodeURIComponent(query)}` : ""}`).then(setItems).catch((err) => setError(err.message)).finally(() => setLoading(false)); }, [kind, query, refresh]);
  const visible = items;
  async function mark(item: RecordItem, status: string) { await api(screen === "bookings" ? `/workflow/attendance/${item.id}` : `/records/${kind}/${item.id}`, { method: screen === "bookings" ? "POST" : "PATCH", body: JSON.stringify({ status }) }); onRefresh(); }
  const columns = screen === "members" ? ["name", "email", "plan", "facility", "visits", "status"] : screen === "trainers" ? ["name", "speciality", "facilities", "sessions", "attendance", "status"] : screen === "classes" ? ["name", "trainer", "facility", "schedule", "capacity", "status"] : screen === "bookings" ? ["member", "class", "facility", "date", "time", "status"] : screen === "facilities" ? ["name", "city", "members", "trainers", "capacity", "status"] : screen === "payments" ? ["id", "member", "type", "amount", "method", "status"] : screen === "access" ? ["member", "facility", "event", "time", "result"] : screen === "notifications" ? ["title", "audience", "sent", "opens", "status"] : ["name", "detail", "price", "members", "status"];
  return <div className="page-stack"><div className="page-intro"><div><p>{pageCopy[screen] ?? "Keep your gym operations clear, connected, and ready for the next session."}</p></div><button className="primary" onClick={() => setModal(true)}><Icon name="plus" size={15} color="#fff" />{screen === "members" ? "Add client" : screen === "bookings" ? "New booking" : `Create ${screen.slice(0, -1)}`}</button></div><div className="toolbar"><div className="search-field"><Icon name="analytics" size={15} color="#93a29a" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${titles[screen]?.[1].toLowerCase() ?? "records"}…`} /></div><select><option>All status</option><option>Active</option><option>Pending</option><option>Expired</option></select><span className="result-count">{items.length} records</span></div><section className="card table-card">{loading ? <div className="loading">Loading club records…</div> : error ? <div className="empty">{error}</div> : visible.length === 0 ? <div className="empty">No records yet. Add one to start this workflow.</div> : <div className="table-wrap"><table><thead><tr>{columns.map((column) => <th key={column}>{column.replace(/([A-Z])/g, " $1")}</th>)}<th></th></tr></thead><tbody>{visible.map((item) => <tr key={item.id} onClick={() => setSelected(item)}>{columns.map((column) => <td key={column}>{column === "status" || column === "result" ? <Badge>{String(item[column] ?? "—")}</Badge> : column === "name" || column === "member" ? <><span className="avatar">{String(item.initials ?? item[column] ?? "GX").slice(0, 2).toUpperCase()}</span><b>{item[column] ?? "—"}</b></> : String(item[column] ?? "—")}</td>)}<td>{screen === "bookings" && <button className="small-action" onClick={(e) => { e.stopPropagation(); mark(item, item.status === "Present" ? "No-show" : "Present"); }}>{item.status === "Present" ? "No-show" : "Check in"}</button>}{screen === "members" && <button className="small-action" onClick={(e) => { e.stopPropagation(); onNavigate("bookings"); }}>Book</button>}</td></tr>)}</tbody></table></div>}</section>{selected && <div className="detail-card card"><button className="icon-btn close-detail" onClick={() => setSelected(null)}>×</button><div className="profile-heading"><span className="avatar large">{String(selected.initials ?? selected.name ?? selected.member ?? "GX").slice(0, 2).toUpperCase()}</span><div><div className="eyebrow">{screen === "members" ? "CLIENT PROFILE" : screen.toUpperCase()}</div><h2>{selected.name ?? selected.member ?? selected.title}</h2><p>{selected.email ?? selected.speciality ?? selected.class ?? selected.event ?? "Connected operational record"}</p></div></div><div className="detail-facts">{Object.entries(selected).filter(([key]) => !["id", "kind", "initials", "createdAt", "updatedAt"].includes(key)).slice(0, 8).map(([key, value]) => <div key={key}><span>{key}</span><b>{String(value)}</b></div>)}</div>{screen === "members" && <div className="linked-note"><Icon name="bookings" color="#0e6e3c" /><span>Bookings, membership access, payments, and attendance for this client stay linked to this profile.</span></div>}</div>}{modal && <FormModal screen={screen} onClose={() => setModal(false)} onSaved={onRefresh} />}</div>;
}

function TimetablePage({ onNavigate }: { onNavigate: (screen: string) => void }) {
  const [view, setView] = useState<"month" | "day">("month");
  const [facility, setFacility] = useState("All facilities");
  const [trainer, setTrainer] = useState("All trainers");
  const [className, setClassName] = useState("All classes");
  const [day, setDay] = useState(12);
  const sessions = [
    { day: 12, time: "07:00", end: "08:00", name: "Strength Training", trainer: "Rahul Verma", facility: "GYMX Westlands", booked: 20, capacity: 24, color: "green" },
    { day: 12, time: "08:30", end: "09:30", name: "Yoga Flow", trainer: "Emily Tran", facility: "GYMX Kilimani", booked: 16, capacity: 18, color: "purple" },
    { day: 12, time: "10:00", end: "11:00", name: "Pilates", trainer: "Samantha Lee", facility: "GYMX Westlands", booked: 12, capacity: 16, color: "orange" },
    { day: 13, time: "06:30", end: "07:30", name: "HIIT Workout", trainer: "Jordan Kim", facility: "Alpha Fit Harlequins", booked: 15, capacity: 20, color: "blue" },
    { day: 13, time: "09:00", end: "10:00", name: "Zumba Dance", trainer: "Samantha Lee", facility: "GYMX Kilimani", booked: 18, capacity: 22, color: "orange" },
    { day: 14, time: "07:00", end: "08:00", name: "Strength Training", trainer: "Rahul Verma", facility: "GYMX Westlands", booked: 22, capacity: 24, color: "green" },
    { day: 15, time: "08:30", end: "09:30", name: "Yoga Flow", trainer: "Emily Tran", facility: "GYMX Kilimani", booked: 14, capacity: 18, color: "purple" },
    { day: 16, time: "18:00", end: "19:00", name: "HIIT Workout", trainer: "Jordan Kim", facility: "Alpha Fit Harlequins", booked: 19, capacity: 20, color: "blue" },
    { day: 18, time: "07:00", end: "08:00", name: "Strength Training", trainer: "Rahul Verma", facility: "GYMX Westlands", booked: 17, capacity: 24, color: "green" },
    { day: 19, time: "10:00", end: "11:00", name: "Pilates", trainer: "Samantha Lee", facility: "GYMX Westlands", booked: 11, capacity: 16, color: "orange" },
    { day: 21, time: "09:00", end: "10:00", name: "Zumba Dance", trainer: "Samantha Lee", facility: "GYMX Kilimani", booked: 20, capacity: 22, color: "orange" },
  ];
  const filtered = sessions.filter((session) => (facility === "All facilities" || session.facility === facility) && (trainer === "All trainers" || session.trainer === trainer) && (className === "All classes" || session.name === className));
  const daySessions = filtered.filter((session) => session.day === day);
  const days = Array.from({ length: 30 }, (_, index) => index + 1);
  const weekdays = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
  return <div className="timetable-workspace">
    <div className="timetable-toolbar card">
      <div className="filter-block"><span>Facility</span><select value={facility} onChange={(e) => setFacility(e.target.value)}><option>All facilities</option><option>GYMX Westlands</option><option>GYMX Kilimani</option><option>Alpha Fit Harlequins</option><option>GYMX Kilimani</option></select></div>
      <div className="filter-block"><span>Trainer</span><select value={trainer} onChange={(e) => setTrainer(e.target.value)}><option>All trainers</option><option>Rahul Verma</option><option>Emily Tran</option><option>Jordan Kim</option><option>Samantha Lee</option></select></div>
      <div className="filter-block"><span>Class</span><select value={className} onChange={(e) => setClassName(e.target.value)}><option>All classes</option><option>Strength Training</option><option>Yoga Flow</option><option>HIIT Workout</option><option>Pilates</option><option>Zumba Dance</option></select></div>
      <div className="toolbar-rule" />
      <button className="calendar-arrow" aria-label="Previous month">‹</button><div className="month-label"><strong>June 2025</strong><small>{filtered.length} sessions · {filtered.reduce((total, session) => total + session.booked, 0)} spots booked</small></div><button className="calendar-arrow" aria-label="Next month">›</button>
      <div className="view-toggle" role="group" aria-label="Timetable view"><button type="button" aria-pressed={view === "month"} className={view === "month" ? "selected" : ""} onClick={() => setView("month")}>Month</button><button type="button" aria-pressed={view === "day"} className={view === "day" ? "selected" : ""} onClick={() => setView("day")}>Day</button></div>
      <button className="primary timetable-action" onClick={() => onNavigate("classes")}><Icon name="plus" size={15} color="#fff" />Create session</button>
    </div>
    {view === "month" ? <section className="calendar-panel card"><div className="calendar-weekdays">{weekdays.map((weekday) => <span key={weekday}>{weekday}</span>)}</div><div className="month-grid">{days.map((date) => { const items = filtered.filter((session) => session.day === date); return <button className={date === day ? "day-cell selected-day" : "day-cell"} key={date} onClick={() => { setDay(date); setView("day"); }}><span className="date-number">{date}</span><div className="day-sessions">{items.slice(0, 3).map((session) => <span className={`session-chip ${session.color}`} key={`${session.day}-${session.time}`}><b>{session.time}</b>{session.name}</span>)}{items.length > 3 && <small>+{items.length - 3} more</small>}</div></button>; })}</div></section> : <section className="day-panel card"><div className="day-panel-head"><div><div className="eyebrow">THURSDAY, JUNE {day}, 2025</div><h2>{daySessions.length ? "Scheduled sessions" : "No sessions scheduled"}</h2><p>Open a session roster to mark attendance and view the linked clients.</p></div><button className="secondary" onClick={() => setView("month")}>Back to month</button></div><div className="day-session-list">{["06:00", "07:00", "08:00", "09:00", "10:00", "11:00", "18:00"].map((time) => { const item = daySessions.find((session) => session.time === time); return <div className="day-time-row" key={time}><span className="time-label">{time}</span><div className="time-line" />{item && <div className={`day-session-card ${item.color}`}><div className="session-color-bar" /><div className="day-session-info"><strong>{item.name}</strong><span>{item.trainer} · {item.facility}</span></div><div className="session-capacity"><b>{item.booked}/{item.capacity}</b><small>booked</small><div className="meter"><span style={{ width: `${(item.booked / item.capacity) * 100}%` }} /></div></div><button className="small-action" onClick={() => onNavigate("bookings")}>Open roster</button></div>}</div>; })}</div></section>}
  </div>;
}

function TrainerModule({ screen, onNavigate }: { screen: string; onNavigate: (screen: string) => void }) {
  if (screen === "timetable") return <TimetablePage onNavigate={onNavigate} />;
  return <div className="trainer-banner card"><div className="trainer-icon"><Icon name="trainers" size={25} /></div><div><div className="eyebrow">TRAINER WORKFLOW</div><h2>Keep every session ready to run</h2><p>Trainers sign in to see only assigned sessions, open a roster, mark Present or No-show, and leave session notes. Admins control access and assignments.</p></div><button className="secondary" onClick={() => onNavigate("bookings")}>Open today’s rosters</button></div>;
}

function useWorkflowData<T>(path: string) {
  const [data, setData] = useState<T | null>(null); const [error, setError] = useState(""); const [loading, setLoading] = useState(true); const [version, setVersion] = useState(0);
  useEffect(() => {
    let cancelled = false;
    const load = () => api<T>(path).then((result) => { if (!cancelled) { setData(result); setError(""); } }).catch((err) => { if (!cancelled) setError(err instanceof Error ? err.message : "Unable to refresh this workflow."); }).finally(() => { if (!cancelled) setLoading(false); });
    load(); const poll = window.setInterval(load, 10000);
    return () => { cancelled = true; window.clearInterval(poll); };
  }, [path, version]);
  return { data, error, loading, reload: () => setVersion((v) => v + 1) };
}

function WorkflowMessage({ loading, error }: { loading: boolean; error: string }) {
  if (loading) return <div className="loading">Loading live workflow…</div>;
  if (error) return <div className="empty">{error}</div>;
  return null;
}

function FrontDeskPage() {
  const { data, loading, error, reload } = useWorkflowData<{ gate: RecordItem; members: RecordItem[]; checkins: RecordItem[]; passes: RecordItem[]; pendingApplications: RecordItem[] }>("/workflow/frontdesk");
  const [lookup, setLookup] = useState(""); const [override, setOverride] = useState(false); const [message, setMessage] = useState(""); const [passMember, setPassMember] = useState(""); const [passReason, setPassReason] = useState("Front desk exception"); const [busy, setBusy] = useState(false);
  async function checkIn(qrCode = false) {
    setBusy(true); setMessage("");
    try { const result = await api<RecordItem>("/workflow/checkin", { method: "POST", body: JSON.stringify(qrCode ? { qrCode: lookup, override } : { memberName: lookup, override }) }); setMessage(`${result.result}: ${result.member} · ${result.reason}`); reload(); }
    catch (err) { setMessage(err instanceof Error ? err.message : "Unable to record check-in."); } finally { setBusy(false); }
  }
  async function issuePass() {
    setBusy(true); setMessage("");
    try { const result = await api<RecordItem>("/workflow/temp-pass", { method: "POST", body: JSON.stringify({ member: passMember, reason: passReason }) }); setMessage(`Temporary pass issued to ${result.member}.`); setPassMember(""); reload(); }
    catch (err) { setMessage(err instanceof Error ? err.message : "Unable to issue a temporary pass."); } finally { setBusy(false); }
  }
  return <div className="page-stack workflow-page"><div className="workflow-hero card"><div><div className="eyebrow">RECEPTION WORKSPACE</div><h2>Member entry, resolved in seconds</h2><p>QR lookup is simulated here; the operational record is ready for an eventual gate integration.</p></div><div className="gate-status"><i /> Gate status <b>{data?.gate.status ?? "Checking…"}</b><small>{data?.gate.mode}</small></div></div><WorkflowMessage loading={loading} error={error} />{message && <div className={`workflow-message ${message.startsWith("Allowed") || message.startsWith("Temporary") ? "success" : "warning"}`}>{message}</div>}<div className="frontdesk-grid"><section className="card checkin-card"><div className="section-head"><div><h2>Find or scan a member</h2><p>Enter a member name, record ID, or simulated QR value.</p></div><Badge>Live</Badge></div><div className="lookup-row"><input value={lookup} onChange={(e) => setLookup(e.target.value)} placeholder="Name, member ID, or QR code" /><button className="secondary" disabled={!lookup || busy} onClick={() => checkIn(true)}>Scan QR</button><button className="primary" disabled={!lookup || busy} onClick={() => checkIn()}>{busy ? "Checking…" : "Manual check-in"}</button></div><label className="inline-check"><input type="checkbox" checked={override} onChange={(e) => setOverride(e.target.checked)} />Reception override (recorded in audit history)</label><div className="member-quick-list">{(data?.members ?? []).slice(0, 5).map((member) => <button key={member.id} onClick={() => setLookup(String(member.name))}><span className="avatar">{String(member.initials ?? member.name).slice(0, 2)}</span><span><b>{member.name}</b><small>{member.plan} · {member.status}</small></span><span>{member.memberCode ?? `#${member.id}`}</span></button>)}</div></section><section className="card temp-pass-card"><div className="section-head"><div><h2>Issue temporary pass</h2><p>For a paid drop-in or a documented exception.</p></div></div><select value={passMember} onChange={(e) => setPassMember(e.target.value)}><option value="">Select member</option>{(data?.members ?? []).map((member) => <option key={member.id}>{member.name}</option>)}</select><input value={passReason} onChange={(e) => setPassReason(e.target.value)} placeholder="Reason" /><button className="primary full" disabled={!passMember || busy} onClick={issuePass}>Issue today-only pass</button><div className="pass-list">{(data?.passes ?? []).slice(0, 3).map((pass) => <div key={pass.id}><b>{pass.member}</b><span>{pass.passType} · {pass.status}</span></div>)}</div></section></div><section className="card entry-log-card"><div className="section-head"><div><h2>Live entry feed</h2><p>Allowed and denied attempts with clear reasons.</p></div><button className="text-btn" onClick={reload}>Refresh now</button></div><div className="entry-feed">{(data?.checkins ?? []).map((entry) => <div className="entry-row" key={entry.id}><span className={`entry-dot ${entry.result === "Allowed" ? "allowed" : "denied"}`} /><div><b>{entry.member}</b><small>{entry.method} · {entry.facility}</small></div><div className="entry-reason">{entry.reason}</div><Badge>{String(entry.result)}</Badge></div>)}</div></section></div>;
}

function ApplicationsPage() {
  const { data, loading, error, reload } = useWorkflowData<RecordItem[]>("/workflow/applications"); const [message, setMessage] = useState(""); const [busyId, setBusyId] = useState<number | null>(null);
  async function review(id: number, action: string) { setBusyId(id); setMessage(""); try { const item = await api<RecordItem>(`/workflow/applications/${id}/review`, { method: "POST", body: JSON.stringify({ action }) }); setMessage(`${item.member}: ${item.status}. Member-facing status is now ${item.memberStatus}.`); reload(); } catch (err) { setMessage(err instanceof Error ? err.message : "Unable to review application."); } finally { setBusyId(null); } }
  return <div className="page-stack workflow-page"><div className="workflow-hero card"><div><div className="eyebrow">MANAGEMENT REVIEW</div><h2>Membership applications & KYC</h2><p>Review document metadata only. No third-party verification or file contents are exposed here.</p></div><Badge>{String((data ?? []).filter((item) => item.status === "Pending review").length)} pending</Badge></div><WorkflowMessage loading={loading} error={error} />{message && <div className="workflow-message success">{message}</div>}<div className="application-list">{(data ?? []).map((application) => <section className="card application-card" key={application.id}><div className="application-head"><div><span className="avatar large">{String(application.member).slice(0, 2)}</span><div><h2>{application.member}</h2><p>{application.plan} · {application.facility} · submitted {application.submitted}</p></div></div><div><Badge>{String(application.status)}</Badge><small>KYC: {String(application.kyc)}</small></div></div><div className="document-list">{(application.documents ?? []).map((document: RecordItem, index: number) => <div key={`${document.type}-${index}`}><span>{document.type}</span><b>{document.filename}</b><Badge>{String(document.status)}</Badge></div>)}</div>{application.notes && <div className="review-note">{application.notes}</div>}<div className="review-actions"><button className="secondary" disabled={busyId === application.id} onClick={() => review(application.id, "correction")}>Request correction</button><button className="secondary danger-action" disabled={busyId === application.id} onClick={() => review(application.id, "reject")}>Reject</button><button className="primary" disabled={busyId === application.id} onClick={() => review(application.id, "approve")}>{busyId === application.id ? "Saving…" : "Approve application"}</button></div></section>)}</div></div>;
}

function CoachPage() {
  const { data, loading, error, reload } = useWorkflowData<{ sessions: RecordItem[]; safetyNotes: RecordItem[] }>("/workflow/coach"); const [selectedId, setSelectedId] = useState<number | null>(null); const [note, setNote] = useState(""); const [message, setMessage] = useState("");
  const session = (data?.sessions ?? []).find((item) => item.id === selectedId) ?? data?.sessions?.[0];
  async function attendance(id: number, status: string, firstClass = false) { try { await api(`/workflow/attendance/${id}`, { method: "POST", body: JSON.stringify({ status, firstClass, sessionNote: note }) }); setMessage(`Attendance recorded as ${status}.`); reload(); } catch (err) { setMessage(err instanceof Error ? err.message : "Unable to record attendance."); } }
  async function markAll() { if (!session) return; await Promise.all((session.roster ?? []).filter((item: RecordItem) => item.status !== "Present").map((item: RecordItem) => attendance(item.id, "Present", Boolean(item.firstClass)))); }
  const roster = (session?.roster ?? []) as RecordItem[];
  return <div className="page-stack workflow-page"><div className="workflow-hero card"><div><div className="eyebrow">COACH VIEW</div><h2>Live roster & safety summary</h2><p>Only the alert and coaching guidance required to run today’s session are displayed.</p></div><button className="secondary" onClick={reload}>Refresh roster</button></div><WorkflowMessage loading={loading} error={error} />{message && <div className="workflow-message success">{message}</div>}<div className="coach-layout"><aside className="card session-picker"><h2>Today’s sessions</h2>{(data?.sessions ?? []).map((item) => <button key={item.id} className={session?.id === item.id ? "selected" : ""} onClick={() => setSelectedId(item.id)}><b>{item.name}</b><small>{item.time} · {item.facility}</small><span>{item.booked ?? (item.members ?? 0) + (item.dropIns ?? 0)}/{item.capacity}</span></button>)}</aside><section className="card roster-card">{session ? <><div className="section-head"><div><div className="eyebrow">{session.time} · {session.facility}</div><h2>{session.name}</h2><p>{session.trainer} · current capacity and attendance</p></div><Badge>{String((session.booked ?? (session.members ?? 0) + (session.dropIns ?? 0)) + "/" + session.capacity)}</Badge></div><div className="capacity-strip"><span><b>{session.members ?? 0}</b>Members</span><span><b>{session.dropIns ?? 0}</b>Drop-ins</span><span><b>{session.addOnPasses ?? 0}</b>Add-on passes</span><span><b>{roster.filter((item) => item.status === "Present").length}</b>Present</span></div><div className="roster-list">{roster.length === 0 ? <div className="empty">No bookings in this session yet.</div> : roster.map((item) => <div className="roster-row" key={item.id}><span className="avatar">{String(item.initials ?? item.member).slice(0, 2)}</span><div className="roster-member"><b>{item.member}</b><small>{item.membership ?? "Member"} {item.dropIn ? "· Drop-in" : ""} {item.addOnPass ? "· Add-on pass" : ""}</small>{item.firstClass && <em>First class</em>}</div>{item.safety && <div className="safety-alert"><b>Safety: {item.safety.alert}</b><span>{item.safety.guidance}</span></div>}<div className="attendance-actions"><Badge>{String(item.status)}</Badge><button className="small-action" onClick={() => attendance(item.id, item.status === "Present" ? "No-show" : "Present", Boolean(item.firstClass))}>{item.status === "Present" ? "No-show" : "Present"}</button></div></div>)}</div><textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional session note applied to the next attendance action" /><div className="roster-footer"><button className="primary" onClick={markAll}>Mark all present</button><span>{note ? "Session note ready" : "Add a session note if needed"}</span></div></> : <div className="empty">No assigned sessions.</div>}</section></div></div>;
}

function ProgrammingPage() {
  const { data, loading, error, reload } = useWorkflowData<RecordItem[]>("/workflow/programming"); const [values, setValues] = useState({ title: "", date: "Today", workout: "", standards: "", scaling: "" }); const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false);
  async function publish(event: FormEvent) { event.preventDefault(); setBusy(true); setMessage(""); try { await api("/workflow/programming", { method: "POST", body: JSON.stringify(values) }); setValues({ title: "", date: "Today", workout: "", standards: "", scaling: "" }); setMessage("Programming published to the member experience."); reload(); } catch (err) { setMessage(err instanceof Error ? err.message : "Unable to publish programming."); } finally { setBusy(false); } }
  return <div className="page-stack workflow-page"><div className="workflow-hero card"><div><div className="eyebrow">COACH PROGRAMMING</div><h2>Publish today’s training</h2><p>Daily workouts, movement standards, and scaling alternatives are saved as shared member-facing content.</p></div><Badge>Live refresh</Badge></div>{message && <div className="workflow-message success">{message}</div>}<div className="programming-grid"><form className="card wod-form" onSubmit={publish}><h2>Publish daily WOD</h2><label>Title<input required value={values.title} onChange={(e) => setValues({ ...values, title: e.target.value })} placeholder="Tuesday · Functional Fitness" /></label><label>Date<input value={values.date} onChange={(e) => setValues({ ...values, date: e.target.value })} /></label><label>Workout<textarea required value={values.workout} onChange={(e) => setValues({ ...values, workout: e.target.value })} placeholder="Rounds, movements, reps, and format" /></label><label>Movement standards<textarea value={values.standards} onChange={(e) => setValues({ ...values, standards: e.target.value })} placeholder="What good form looks like" /></label><label>Scaling options<textarea value={values.scaling} onChange={(e) => setValues({ ...values, scaling: e.target.value })} placeholder="Coach-approved alternatives" /></label><button className="primary full" disabled={busy}>{busy ? "Publishing…" : "Publish to members"}</button></form><section className="card published-list"><div className="section-head"><div><h2>Published programming</h2><p>Most recent first</p></div><button className="text-btn" onClick={reload}>Refresh</button></div><WorkflowMessage loading={loading} error={error} />{(data ?? []).map((wod) => <article className="wod-item" key={wod.id}><div><Badge>{String(wod.status)}</Badge><h3>{wod.title}</h3><small>{wod.date} · {wod.author}</small></div><p>{wod.workout}</p><div><b>Standards</b><span>{wod.standards || "No additional standards"}</span></div><div><b>Scaling</b><span>{wod.scaling || "No scaling options published"}</span></div></article>)}</section></div></div>;
}

function CafePage() {
  const { data, loading, error, reload } = useWorkflowData<RecordItem[]>("/workflow/cafe"); const [message, setMessage] = useState(""); const nextStatus: Record<string, string> = { New: "Preparing", Preparing: "Ready", Ready: "Collected" };
  async function move(order: RecordItem) { const status = nextStatus[String(order.status)]; if (!status) return; try { const result = await api<RecordItem>(`/workflow/cafe/${order.id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }); setMessage(`Order #${result.orderNumber} is ${String(result.memberStatus).toLowerCase()}.`); reload(); } catch (err) { setMessage(err instanceof Error ? err.message : "Unable to update order."); } }
  return <div className="page-stack workflow-page"><div className="workflow-hero card"><div><div className="eyebrow">BARISTA DASHBOARD</div><h2>Active preorder tickets</h2><p>Each transition updates the same order status that the member sees—no duplicate entry required.</p></div><Badge>{String((data ?? []).filter((item) => !["Collected", "Cancelled"].includes(String(item.status))).length)} active</Badge></div><WorkflowMessage loading={loading} error={error} />{message && <div className="workflow-message success">{message}</div>}<div className="order-grid">{(data ?? []).map((order) => <article className={`card order-ticket ${String(order.status).toLowerCase()}`} key={order.id}><div className="order-top"><span>ORDER #{order.orderNumber}</span><Badge>{String(order.status)}</Badge></div><h2>{order.member}</h2><p>{order.items}</p><div className="order-meta"><span>Pickup {order.pickup} · {order.session}</span><span>{order.payment}</span></div>{nextStatus[String(order.status)] ? <button className="primary full" onClick={() => move(order)}>{nextStatus[String(order.status)] === "Preparing" ? "Mark as preparing" : nextStatus[String(order.status)] === "Ready" ? "Ready for pickup" : "Mark collected"}</button> : <div className="order-complete">Member status: {order.memberStatus}</div>}</article>)}</div></div>;
}

function AuditPage() {
  const { data, loading, error, reload } = useWorkflowData<RecordItem[]>("/workflow/audit");
  return <div className="page-stack workflow-page"><div className="workflow-hero card"><div><div className="eyebrow">AUDITABLE OPERATIONS</div><h2>Workflow event history</h2><p>New events auto-refresh every 10 seconds. Staff decisions are preserved alongside the shared record.</p></div><button className="secondary" onClick={reload}>Refresh now</button></div><section className="card audit-card"><WorkflowMessage loading={loading} error={error} />{(data ?? []).map((event) => <div className="audit-row" key={event.id}><div className="audit-mark"><Icon name="workflow" size={15} /></div><div><b>{event.summary}</b><small>{event.eventType} · {event.actor}</small></div><time>{event.createdAt ? new Date(String(event.createdAt)).toLocaleString() : "Just now"}</time></div>)}</section></div>;
}

function SettingsPage() { const [saved, setSaved] = useState(false); return <div className="settings-grid"><section className="card settings-card"><h2>Gym permissions</h2><p>Control what members can do from the client app.</p>{["Allow online bookings", "Allow membership purchases", "Allow waitlist", "Allow cancellations", "Show trainer contact details"].map((item, i) => <label className="toggle-row" key={item}><span><b>{item}</b><small>{["Members can book scheduled sessions", "Purchase plans without staff help", "Join a waitlist when a class is full", "Cancel before the class starts", "Share the assigned trainer profile"][i]}</small></span><input type="checkbox" defaultChecked={i < 3} /></label>)}<button className="primary" onClick={() => { setSaved(true); setTimeout(() => setSaved(false), 2200); }}>{saved ? "Settings saved" : "Save settings"}</button></section><section className="card settings-card"><h2>Account & integrations</h2><p>Keep the business identity and staff access current.</p>{["Gym profile", "Staff & roles", "Payment provider", "Door access system"].map((item, i) => <div className="integration-row" key={item}><span className="integration-mark">{["GX", "ST", "KES ", "AC"][i]}</span><div><b>{item}</b><small>{["GYMX · 8 facilities", "4 admins · 12 trainers", "Manual payments enabled", "Connected at 5 facilities"][i]}</small></div><Badge>{i === 2 ? "Setup" : "Connected"}</Badge></div>)}</section></div>; }

function canOpenScreen(role: string, screen: string) {
  if (role === "admin" || role === "manager") return true;
  const roleScreens: Record<string, string[]> = {
    reception: ["dashboard", "frontdesk", "applications", "members", "bookings", "access"],
    coach: ["dashboard", "coach", "programming", "timetable", "classes"],
    trainer: ["dashboard", "coach", "programming", "timetable", "classes"],
    bar: ["dashboard", "cafe"],
    barista: ["dashboard", "cafe"],
  };
  return (roleScreens[role] ?? ["dashboard"]).includes(screen);
}

function App() {
  const [user, setUser] = useState<User | null>(null); const [booting, setBooting] = useState(true); const [screen, setScreen] = useState("dashboard"); const [dashboard, setDashboard] = useState<Dashboard | null>(null); const [refresh, setRefresh] = useState(0); const [search, setSearch] = useState(""); const [error, setError] = useState(""); const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => { api<{ user: User }>("/auth/me").then((result) => setUser(result.user)).catch(() => {}).finally(() => setBooting(false)); }, []);
  useEffect(() => { if (user) api<Dashboard>("/dashboard").then(setDashboard).catch((err) => setError(err.message)); }, [user, refresh]);
  const nav = (next: string) => { setScreen(next); setSearch(""); setMenuOpen(false); };
  const activeItems = useMemo(() => groups.flatMap(([, items]) => items).filter(([id, label]) => canOpenScreen(user?.role ?? "", id) && `${id} ${label}`.toLowerCase().includes(search.toLowerCase())), [search, user?.role]);
  if (booting) return <div className="loading-page">Loading GYMX…</div>;
  if (!user) return <Login onLogin={(nextUser) => { setScreen("dashboard"); setUser(nextUser); }} />;
  return <div className="app-shell">{menuOpen && <button className="drawer-backdrop" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}<aside className={menuOpen ? "sidebar open" : "sidebar"}><div className="brand"><Logo /><div><small>STAFF PORTAL</small></div></div><div className="facility-picker"><Icon name="facilities" size={17} color="#3fbf77" /><div><b>Nairobi clubs</b><small>Westlands · Kilimani · Harlequins</small></div><span>⌄</span></div><nav>{groups.map(([group, items]) => { const permitted = items.filter(([id]) => canOpenScreen(user.role, id)); return permitted.length ? <div className="nav-group" key={group}><div className="nav-label">{group}<span>⌄</span></div>{permitted.map(([id, label]) => <button className={screen === id ? "nav-item active" : "nav-item"} key={id} onClick={() => nav(id)}><Icon name={id} size={16} /><span>{label}</span>{id === "bookings" && <em>12</em>}</button>)}</div> : null; })}</nav><div className="sidebar-footer"><span><i />All systems operational</span><button onClick={async () => { await api("/auth/logout", { method: "POST" }); setUser(null); }}>Sign out</button></div></aside><main className="main"><header className="topbar"><button className="menu-btn" aria-label="Open menu" onClick={() => setMenuOpen(true)}><Icon name="dashboard" size={18} /></button><div><div className="eyebrow">{titles[screen]?.[0] ?? "GYMX"}</div><h1>{titles[screen]?.[1] ?? "Dashboard"}</h1></div><div className="top-actions"><div className="global-search"><Icon name="analytics" size={15} color="#8b9a92" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search workspaces…" />{search && <div className="search-results">{activeItems.slice(0, 7).map(([id, label]) => <button key={id} onClick={() => nav(id)}><Icon name={id} size={14} />{label}</button>)}</div>}</div><button className="bell"><Icon name="notifications" size={18} /><i /></button><div className="top-divider" /><div className="user-chip"><span>{user.name.slice(0, 2).toUpperCase()}</span><div><b>{user.name}</b><small>{user.role === "admin" ? "Super Admin" : user.role}</small></div></div></div></header><div className="content">{error && <div className="form-error global-error">{error}</div>}{screen === "dashboard" ? <DashboardPage data={dashboard} onNavigate={nav} role={user.role} /> : screen === "frontdesk" ? <FrontDeskPage /> : screen === "applications" ? <ApplicationsPage /> : screen === "coach" ? <CoachPage /> : screen === "programming" ? <ProgrammingPage /> : screen === "cafe" ? <CafePage /> : screen === "audit" ? <AuditPage /> : screen === "settings" ? <SettingsPage /> : screen === "analytics" ? <div className="page-stack"><TrainerModule screen={screen} onNavigate={nav} /><CollectionPage screen="payments" refresh={refresh} onRefresh={() => setRefresh((v) => v + 1)} onNavigate={nav} /></div> : <><TrainerModule screen={screen} onNavigate={nav} />{screen === "timetable" ? <div className="card timetable"><div className="section-head"><div><h2>Today’s sessions</h2><p>Open a roster to connect attendance to each client profile.</p></div><button className="primary" onClick={() => nav("coach")}>Open coach roster</button></div>{["07:00 AM", "08:30 AM", "09:00 AM", "10:00 AM"].map((time, i) => <div className="session-row" key={time}><b>{time}</b><div><strong>{["Strength Training", "Yoga Flow", "Zumba Dance", "Pilates"][i]}</strong><span>{["Rahul Verma · GYMX Westlands", "Emily Tran · GYMX Kilimani", "Samantha Lee · GYMX Kilimani", "Samantha Lee · GYMX Westlands"][i]}</span></div><span className="session-count">{[20, 16, 18, 12][i]} booked</span><button className="small-action" onClick={() => nav("coach")}>Open roster</button></div>)}</div> : <CollectionPage screen={screen} refresh={refresh} onRefresh={() => setRefresh((v) => v + 1)} onNavigate={nav} />}</>}</div></main></div>;
}

export default App;