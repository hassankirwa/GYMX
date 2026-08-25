import { useMemo, useState } from "react";
import "./GymxMarketplace.css";

type IconName = "search" | "bell" | "arrow" | "heart" | "plus" | "check" | "sliders" | "clock";

const ICONS: Record<IconName, string> = {
  search: "M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16Zm5.5-2 4 4",
  bell: "M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  heart: "M20.8 8.8c0 5.3-8.8 10.5-8.8 10.5S3.2 14.1 3.2 8.8A4.6 4.6 0 0 1 12 6.2a4.6 4.6 0 0 1 8.8 2.6Z",
  plus: "M12 5v14M5 12h14",
  check: "m5 12 5 5L19 7",
  sliders: "M4 6h16M7 6v4m-3 8h16m-6 0v-4",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-14v5l3 2",
};

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>;
}

const offers = [
  { id: "a", kind: "PERSONAL", title: "A stronger week, built around you.", detail: "A 45-minute reset with a coach who gets your goal.", name: "Maya Chen", role: "Strength · Mobility", time: "Tue 18:30", color: "plum", price: "€18" },
  { id: "b", kind: "SMALL GROUP", title: "Train with people who show up.", detail: "Low-key, high-focus sessions. Eight spots, one good hour.", name: "Foundry Club", role: "Athletic conditioning", time: "Wed 07:15", color: "ochre", price: "€12" },
  { id: "c", kind: "ON DEMAND", title: "Move well, wherever you are.", detail: "A quiet 20-minute session for the days that run long.", name: "GYMX Studio", role: "Mobility · Core", time: "Anytime", color: "sage", price: "Included" },
];

const goals = ["Get stronger", "Move better", "Meet my people", "Just browse"];

export default function GymxMarketplace() {
  const [goal, setGoal] = useState("Get stronger");
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState<string[]>([]);
  const [added, setAdded] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [toast, setToast] = useState("");

  const filtered = useMemo(() => offers.filter((offer) => `${offer.title} ${offer.name} ${offer.role}`.toLowerCase().includes(query.toLowerCase())), [query]);
  const toggleSave = (id: string) => setSaved((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id]);
  const addToWeek = (offer: typeof offers[number]) => {
    setAdded((items) => items.includes(offer.id) ? items : [...items, offer.id]);
    setToast(`${offer.name} added to your week`);
    window.setTimeout(() => setToast(""), 2200);
  };

  return (
    <main className="gm-shell">
      <header className="gm-header">
        <div className="gm-brand"><span className="gm-mark">G</span><span>GYMX</span></div>
        <div className="gm-header-actions"><button className="gm-icon-button" aria-label="Notifications"><Icon name="bell" size={18} /></button><div className="gm-avatar">EL</div></div>
      </header>

      <section className="gm-intro">
        <p className="gm-kicker">MEMBER MARKETPLACE <span>·</span> 06:42</p>
        <h1>Find a way<br /><em>in.</em></h1>
        <p className="gm-intro-copy">Not a directory. A considered shortlist for how you want to feel this week.</p>
      </section>

      <div className="gm-search-row">
        <label className="gm-search"><Icon name="search" size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a coach, club or class" /></label>
        <button className={`gm-filter ${showFilters ? "is-active" : ""}`} onClick={() => setShowFilters(!showFilters)} aria-label="Toggle filters"><Icon name="sliders" size={18} /></button>
      </div>
      {showFilters && <div className="gm-filter-panel"><span>NEAR ME</span><span>THIS WEEK</span><span>UNDER €20</span></div>}

      <section className="gm-goals">
        <div className="gm-section-label"><span>Start with a feeling</span><small>01 / 03</small></div>
        <div className="gm-goal-scroll">{goals.map((item) => <button key={item} className={`gm-goal ${goal === item ? "selected" : ""}`} onClick={() => setGoal(item)}>{item}{goal === item && <Icon name="arrow" size={15} />}</button>)}</div>
      </section>

      <section className="gm-shortlist">
        <div className="gm-section-label"><span>Made for you</span><small>{filtered.length} PICKS</small></div>
        {filtered.length === 0 ? <div className="gm-empty"><span>Nothing matched that search.</span><button onClick={() => setQuery("")}>Clear search <Icon name="arrow" size={14} /></button></div> : filtered.map((offer) => (
          <article className={`gm-offer ${offer.color}`} key={offer.id}>
            <div className="gm-offer-top"><span className="gm-offer-kind">{offer.kind}</span><button className={`gm-save ${saved.includes(offer.id) ? "saved" : ""}`} onClick={() => toggleSave(offer.id)} aria-label="Save offer"><Icon name="heart" size={18} /></button></div>
            <h2>{offer.title}</h2><p className="gm-detail">{offer.detail}</p>
            <div className="gm-offer-meta"><div className="gm-person"><span className="gm-person-face">{offer.name.split(" ").map((part) => part[0]).join("")}</span><span><b>{offer.name}</b><small>{offer.role}</small></span></div><span className="gm-time"><Icon name="clock" size={14} />{offer.time}</span></div>
            <div className="gm-offer-footer"><span className="gm-price">{offer.price}<small>{offer.price === "Included" ? "" : " / session"}</small></span><button className={`gm-add ${added.includes(offer.id) ? "done" : ""}`} onClick={() => addToWeek(offer)}>{added.includes(offer.id) ? <><Icon name="check" size={15} /> In your week</> : <><Icon name="plus" size={15} /> Add to week</>}</button></div>
          </article>
        ))}
      </section>

      <section className="gm-week">
        <div><p className="gm-kicker">YOUR WEEK <span>·</span> {added.length} SAVED</p><h3>A little momentum<br />goes a long way.</h3></div>
        <button onClick={() => setToast(added.length ? "Your week is ready to book" : "Pick a session above to begin")}><Icon name="arrow" size={19} /></button>
      </section>
      <nav className="gm-nav"><button className="active"><span>◒</span>Explore</button><button onClick={() => setToast("Your bookings are up to date")}><span>□</span>Bookings</button><button onClick={() => setToast("Profile settings coming right up")}><span>○</span>Profile</button></nav>
      {toast && <div className="gm-toast"><Icon name="check" size={15} />{toast}</div>}
    </main>
  );
}