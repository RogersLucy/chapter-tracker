import { useState, useMemo, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, LineChart, Line,
} from "recharts";

// ─── Supabase Setup ───────────────────────────────────────────────────────────
// These are read from environment variables when deployed on Vercel.
// Without them the app falls back to built-in demo data automatically.

const SUPABASE_URL = process.env.REACT_APP_SUPABASE_URL;
const SUPABASE_KEY = process.env.REACT_APP_SUPABASE_ANON_KEY;
const supabase = SUPABASE_URL && SUPABASE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_KEY)
  : null;

// Convert a Supabase database row → the shape the component uses
function rowToEvent(r) {
  return {
    id:          r.id,
    chapter:     r.chapter,
    date:        r.date,
    tag:         r.tag,
    subtag:      r.subtag || undefined,
    attendees:   r.attendees   || 0,
    emailsAdded: r.emails_added || 0,
    funding:     parseFloat(r.funding) || 0,
  };
}

// ─── Constants ────────────────────────────────────────────────────────────────

const CHAPTERS = [
  "Aberdeen","Birmingham","Brighton","Cambridge","Ealing","Edinburgh",
  "Hammersmith & Fulham","Leeds","Leicester","Liverpool","Manchester",
  "Milton Keynes","Newbury","Newcastle","Oxford","Putney","Rochester",
  "Sheffield","South Wales","South West England","Southwark",
  "Tunbridge Wells","Westminster",
];

const TAGS = ["Committee Meeting","Social Meeting","Action"];

const TAG_COLORS = {
  "Committee Meeting": "#B8CEFF",
  "Social Meeting":    "#FFB8D4",
  "Action":            "#A8F0C6",
};
const TAG_COLORS_BORDER = {
  "Committee Meeting": "#7B9FE8",
  "Social Meeting":    "#E87BA8",
  "Action":            "#4BC87B",
};
const TAG_COLORS_LINE = {
  "Committee Meeting": "#7B9FE8",
  "Social Meeting":    "#E87BA8",
  "Action":            "#4BC87B",
};
const TAG_COLORS_LIGHT = {
  "Committee Meeting": "#EEF2FF",
  "Social Meeting":    "#FFF0F7",
  "Action":            "#F0FFF7",
};

const CHAPTER_METRICS = [
  { key:"totalEvents",  label:"Total Events",               color:"#C4B5FD", prefix:"" },
  { key:"members",      label:"Members",                    color:"#FDE68A", prefix:"" },
  { key:"avgAttendees", label:"Avg Attendees / Event",      color:"#6EE7B7", prefix:"" },
  { key:"avgEmails",    label:"Avg Emails Added / Event",   color:"#FCA5A5", prefix:"" },
  { key:"avgFunding",   label:"Avg HQ Funding / Event",     color:"#93C5FD", prefix:"£" },
];

const EVENT_METRICS = [
  { key:"attendees",   label:"Attendees",      color:"#6EE7B7", prefix:"" },
  { key:"emailsAdded", label:"Emails Added",   color:"#FCA5A5", prefix:"" },
  { key:"funding",     label:"HQ Funding",     color:"#93C5FD", prefix:"£" },
];

// Action subtags
const ACTION_SUBTAGS = [
  "Local Cleanup","Planning Meeting","Survey/Consulting",
  "Policy Submission","Workshop/Education","Hackathon/Vibe Coding","Other",
];

const SUBTAG_COLORS = {
  "Local Cleanup":          "#B8F0E2",
  "Planning Meeting":       "#F0E2B8",
  "Survey/Consulting":      "#E2B8F0",
  "Policy Submission":      "#B8D4F0",
  "Workshop/Education":     "#F0C8B8",
  "Hackathon/Vibe Coding":  "#C8F0B8",
  "Other":                  "#E0E0F0",
};
const SUBTAG_COLORS_BORDER = {
  "Local Cleanup":          "#4BC8A0",
  "Planning Meeting":       "#C8A04B",
  "Survey/Consulting":      "#A04BC8",
  "Policy Submission":      "#4B88C8",
  "Workshop/Education":     "#C8704B",
  "Hackathon/Vibe Coding":  "#6CC84B",
  "Other":                  "#8888AA",
};

const SUBTAG_METRICS = [
  { key:"count",       label:"Number of Actions",  color:"#A8F0C6", prefix:"" },
  { key:"avgAttendees",label:"Avg Attendees",       color:"#6EE7B7", prefix:"" },
  { key:"avgEmails",   label:"Avg Emails Added",    color:"#FCA5A5", prefix:"" },
  { key:"avgFunding",  label:"Avg HQ Funding (£)",  color:"#93C5FD", prefix:"£" },
];

// Summary line chart metrics — monthly totals/averages
const SUMMARY_METRICS = [
  { key:"totalEvents",    label:"Events",           color:"#A78BFA", prefix:"" },
  { key:"totalAttendees", label:"Attendees",         color:"#34D399", prefix:"" },
  { key:"totalEmails",    label:"Emails Added",      color:"#FB7185", prefix:"" },
  { key:"avgFunding",     label:"Avg HQ Funding (£)",color:"#60A5FA", prefix:"£" },
];

// ─── Demo Data (shown when Supabase is not configured) ────────────────────────

const DEMO_MEMBERS = {
  Aberdeen:25, Birmingham:85, Brighton:40, Cambridge:55, Ealing:30,
  Edinburgh:70, "Hammersmith & Fulham":45, Leeds:65, Leicester:35,
  Liverpool:50, Manchester:90, "Milton Keynes":28, Newbury:22,
  Newcastle:48, Oxford:60, Putney:32, Rochester:18, Sheffield:55,
  "South Wales":38, "South West England":45, Southwark:42,
  "Tunbridge Wells":20, Westminster:95,
};

const DEMO_EVENTS = [
  {id:1,  chapter:"Manchester",         date:"2026-01-15", tag:"Social Meeting",    attendees:45, emailsAdded:12, funding:200},
  {id:2,  chapter:"Manchester",         date:"2026-02-10", tag:"Committee Meeting", attendees:12, emailsAdded:2,  funding:50 },
  {id:3,  chapter:"Manchester",         date:"2026-03-05", tag:"Action",            subtag:"Planning Meeting",      attendees:30, emailsAdded:8,  funding:150},
  {id:4,  chapter:"Birmingham",         date:"2026-01-20", tag:"Social Meeting",    attendees:38, emailsAdded:15, funding:180},
  {id:5,  chapter:"Birmingham",         date:"2026-02-18", tag:"Committee Meeting", attendees:10, emailsAdded:1,  funding:50 },
  {id:6,  chapter:"Birmingham",         date:"2026-03-12", tag:"Action",            subtag:"Local Cleanup",         attendees:25, emailsAdded:9,  funding:120},
  {id:7,  chapter:"Westminster",        date:"2026-01-08", tag:"Social Meeting",    attendees:60, emailsAdded:22, funding:350},
  {id:8,  chapter:"Westminster",        date:"2026-02-05", tag:"Committee Meeting", attendees:15, emailsAdded:3,  funding:75 },
  {id:9,  chapter:"Westminster",        date:"2026-03-20", tag:"Action",            subtag:"Policy Submission",     attendees:40, emailsAdded:14, funding:200},
  {id:10, chapter:"Leeds",              date:"2026-01-25", tag:"Social Meeting",    attendees:35, emailsAdded:10, funding:160},
  {id:11, chapter:"Leeds",              date:"2026-02-22", tag:"Committee Meeting", attendees:8,  emailsAdded:1,  funding:50 },
  {id:12, chapter:"Edinburgh",          date:"2026-01-18", tag:"Social Meeting",    attendees:42, emailsAdded:18, funding:220},
  {id:13, chapter:"Edinburgh",          date:"2026-02-14", tag:"Action",            subtag:"Workshop/Education",    attendees:28, emailsAdded:11, funding:140},
  {id:14, chapter:"Oxford",             date:"2026-01-30", tag:"Social Meeting",    attendees:33, emailsAdded:9,  funding:155},
  {id:15, chapter:"Oxford",             date:"2026-02-28", tag:"Committee Meeting", attendees:9,  emailsAdded:2,  funding:50 },
  {id:16, chapter:"South West England", date:"2026-02-01", tag:"Action",            subtag:"Local Cleanup",         attendees:22, emailsAdded:7,  funding:110},
  {id:17, chapter:"Cambridge",          date:"2026-01-12", tag:"Social Meeting",    attendees:29, emailsAdded:8,  funding:140},
  {id:18, chapter:"Cambridge",          date:"2026-03-15", tag:"Action",            subtag:"Survey/Consulting",     attendees:20, emailsAdded:6,  funding:100},
  {id:19, chapter:"Liverpool",          date:"2026-02-08", tag:"Social Meeting",    attendees:36, emailsAdded:13, funding:170},
  {id:20, chapter:"Sheffield",          date:"2026-01-28", tag:"Social Meeting",    attendees:31, emailsAdded:10, funding:150},
  {id:21, chapter:"Newcastle",          date:"2026-02-15", tag:"Social Meeting",    attendees:28, emailsAdded:9,  funding:140},
  {id:22, chapter:"Brighton",           date:"2026-01-22", tag:"Action",            subtag:"Hackathon/Vibe Coding", attendees:24, emailsAdded:7,  funding:120},
  {id:23, chapter:"Leicester",          date:"2026-02-25", tag:"Committee Meeting", attendees:11, emailsAdded:2,  funding:50 },
  {id:24, chapter:"Southwark",          date:"2026-01-16", tag:"Social Meeting",    attendees:32, emailsAdded:11, funding:155},
  {id:25, chapter:"Ealing",             date:"2026-03-01", tag:"Action",            subtag:"Other",                attendees:18, emailsAdded:5,  funding:90 },
  {id:26, chapter:"Putney",             date:"2026-02-20", tag:"Social Meeting",    attendees:27, emailsAdded:8,  funding:130},
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function formatMonthLabel(ym) {
  const [y, m] = ym.split("-");
  return `${MONTH_NAMES[+m - 1]} '${y.slice(2)}`;
}

// ─── Shared Styles ────────────────────────────────────────────────────────────

const FONT = "'Inter', 'Segoe UI', sans-serif";
const PURPLE = "#5B21B6";
const PURPLE_LIGHT = "#EDE9FE";
const BORDER = "#E5E7EB";
const TEXT_MAIN = "#1F2937";
const TEXT_MUTED = "#6B7280";

const inputStyle = {
  padding:"8px 10px", borderRadius:8, border:`1px solid ${BORDER}`,
  fontSize:13, color:TEXT_MAIN, background:"#fff", outline:"none",
  width:"100%", boxSizing:"border-box", fontFamily:FONT,
};
const labelStyle = {
  fontSize:11, fontWeight:600, color:TEXT_MUTED,
  display:"block", marginBottom:5, textTransform:"uppercase", letterSpacing:0.4,
};
const cardStyle = {
  background:"#fff", borderRadius:16, padding:"22px 26px",
  boxShadow:"0 1px 6px rgba(0,0,0,0.06)", border:`1px solid ${BORDER}`, marginBottom:18,
};
const sectionLabel = {
  fontSize:11, fontWeight:700, color:TEXT_MUTED,
  textTransform:"uppercase", letterSpacing:0.6, margin:"0 0 10px",
};

// ─── Custom Tooltips ──────────────────────────────────────────────────────────

function ChapterTooltip({ active, payload, label, prefix }) {
  if (!active || !payload?.length) return null;
  const v = payload[0].value;
  return (
    <div style={{background:"#fff",border:`1px solid ${BORDER}`,borderRadius:10,padding:"10px 14px",
      fontSize:13,boxShadow:"0 4px 16px rgba(0,0,0,0.1)",fontFamily:FONT}}>
      <div style={{fontWeight:700,color:PURPLE,marginBottom:3}}>{label}</div>
      <div style={{color:TEXT_MAIN}}>{prefix}{typeof v==="number"&&v%1!==0?v.toFixed(1):v}</div>
    </div>
  );
}

function SummaryTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{background:"#fff",border:`1px solid ${BORDER}`,borderRadius:10,padding:"10px 14px",
      fontSize:13,boxShadow:"0 4px 16px rgba(0,0,0,0.1)",fontFamily:FONT}}>
      <div style={{fontWeight:700,color:PURPLE,marginBottom:6}}>{label}</div>
      {payload.map((p,i)=>(
        <div key={i} style={{display:"flex",alignItems:"center",gap:6,marginBottom:3}}>
          <div style={{width:8,height:8,borderRadius:"50%",background:p.stroke}} />
          <span style={{color:TEXT_MUTED,fontSize:12}}>{p.name}:</span>
          <span style={{fontWeight:600}}>{typeof p.value==="number"&&p.value%1!==0?p.value.toFixed(1):p.value}</span>
        </div>
      ))}
    </div>
  );
}

function EventTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div style={{background:"#fff",border:`1px solid ${BORDER}`,borderRadius:10,padding:"12px 16px",
      fontSize:13,boxShadow:"0 4px 16px rgba(0,0,0,0.1)",fontFamily:FONT,minWidth:180}}>
      <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:8}}>
        <span style={{display:"inline-block",width:10,height:10,borderRadius:3,background:TAG_COLORS[d.tag]}} />
        <span style={{fontWeight:700,color:TEXT_MAIN}}>{d.tag}</span>
      </div>
      <div style={{color:TEXT_MUTED,fontSize:11,marginBottom:8}}>{d.date}</div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"4px 12px"}}>
        <span style={{color:TEXT_MUTED}}>Attendees</span><span style={{fontWeight:600}}>{d.attendees}</span>
        <span style={{color:TEXT_MUTED}}>Emails</span><span style={{fontWeight:600}}>{d.emailsAdded}</span>
        <span style={{color:TEXT_MUTED}}>Funding</span><span style={{fontWeight:600}}>£{d.funding}</span>
      </div>
    </div>
  );
}

// ─── Shared Horizontal Bar Chart ──────────────────────────────────────────────

function HorizontalChart({ data, nameKey, valueKey, barColor, prefix, perCell, height }) {
  const h = height || Math.max(data.length * 40 + 60, 300);
  return (
    <div style={{height:h}}>
      <ResponsiveContainer width="100%" height={Math.max(h, 300)}>
        <BarChart data={data} layout="vertical" margin={{left:8,right:36,top:8,bottom:8}} barCategoryGap="28%">
          <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" horizontal={false} />
          <XAxis type="number" tick={{fontSize:11,fill:TEXT_MUTED}} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey={nameKey} width={182} tick={{fontSize:11.5,fill:TEXT_MAIN}} axisLine={false} tickLine={false} />
          <Tooltip content={perCell ? <EventTooltip /> : <ChapterTooltip prefix={prefix||""} />} />
          <Bar dataKey={valueKey} fill={barColor} radius={[0,6,6,0]} maxBarSize={22}>
            {perCell && data.map((entry, i) => (
              <Cell key={i} fill={TAG_COLORS[entry.tag] || "#C4B5FD"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ─── Pill / Button helpers ────────────────────────────────────────────────────

function TagPill({ tag, small }) {
  return (
    <span style={{
      display:"inline-block", padding: small?"2px 7px":"3px 10px",
      borderRadius:20, background:TAG_COLORS[tag]||"#E5E7EB",
      fontSize: small?10:12, color:TEXT_MAIN, fontWeight:500,
      border:`1px solid ${TAG_COLORS_BORDER[tag]||BORDER}`,
    }}>{tag}</span>
  );
}

function MetricPill({ cfg, active, onClick }) {
  return (
    <button onClick={onClick} style={{
      padding:"6px 14px", borderRadius:20, border:`1.5px solid ${active?cfg.color:BORDER}`,
      background:active?cfg.color:"#fff", color:active?TEXT_MAIN:TEXT_MUTED,
      fontSize:12, fontWeight:active?600:400, cursor:"pointer",
      transition:"all .15s", fontFamily:FONT,
    }}>{cfg.label}</button>
  );
}

function TagToggleBtn({ tag, active, onClick }) {
  return (
    <button onClick={onClick} style={{
      display:"flex", alignItems:"center", gap:6,
      padding:"6px 14px", borderRadius:20,
      border:`1.5px solid ${active ? TAG_COLORS_BORDER[tag] : BORDER}`,
      background:active ? TAG_COLORS[tag] : "#fff",
      color:active ? TEXT_MAIN : TEXT_MUTED,
      fontSize:12, fontWeight:active?600:400, cursor:"pointer",
      transition:"all .15s", fontFamily:FONT,
    }}>
      <span style={{
        display:"inline-block", width:8, height:8, borderRadius:2,
        background: active ? TAG_COLORS_BORDER[tag] : "#D1D5DB",
        flexShrink:0,
      }} />
      {tag}
    </button>
  );
}

function TabBtn({ label, active, onClick }) {
  return (
    <button onClick={onClick} style={{
      padding:"9px 20px", borderRadius:9, border:"none", cursor:"pointer",
      fontSize:13, fontWeight:active?600:400,
      background:active?PURPLE_LIGHT:"transparent",
      color:active?PURPLE:TEXT_MUTED,
      transition:"all .15s", fontFamily:FONT,
    }}>{label}</button>
  );
}

// ─── Subtag Tooltip ───────────────────────────────────────────────────────────

function SubtagTooltip({ active, payload, label, prefix }) {
  if (!active || !payload?.length) return null;
  const v = payload[0].value;
  return (
    <div style={{background:"#fff",border:`1px solid ${BORDER}`,borderRadius:10,padding:"10px 14px",
      fontSize:13,boxShadow:"0 4px 16px rgba(0,0,0,0.1)",fontFamily:FONT}}>
      <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:4}}>
        <span style={{width:9,height:9,borderRadius:2,background:SUBTAG_COLORS[label]||"#eee",
          border:`1px solid ${SUBTAG_COLORS_BORDER[label]||"#ccc"}`,display:"inline-block"}} />
        <span style={{fontWeight:700,color:PURPLE}}>{label}</span>
      </div>
      <div style={{color:TEXT_MAIN}}>{prefix}{typeof v==="number"&&v%1!==0?v.toFixed(1):v}</div>
    </div>
  );
}

// ─── Subtag Chart Card ────────────────────────────────────────────────────────

function SubtagChartCard({ data, metric, onMetricChange, title }) {
  const cfg     = SUBTAG_METRICS.find(m=>m.key===metric);
  const hasData = data.some(d=>d.count>0);
  return (
    <div style={{...cardStyle, marginBottom:18}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:10,marginBottom:14}}>
        <p style={{...sectionLabel,margin:0}}>{title || "Action Subtag Breakdown"}</p>
        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
          {SUBTAG_METRICS.map(m=>(
            <button key={m.key} onClick={()=>onMetricChange(m.key)} style={{
              padding:"5px 12px", borderRadius:16,
              border:`1.5px solid ${metric===m.key?m.color:BORDER}`,
              background:metric===m.key?m.color+"33":"#fff",
              color:metric===m.key?TEXT_MAIN:TEXT_MUTED,
              fontSize:11, fontWeight:metric===m.key?600:400,
              cursor:"pointer", transition:"all .15s", fontFamily:FONT,
            }}>{m.label}</button>
          ))}
        </div>
      </div>

      {!hasData ? (
        <div style={{padding:"32px 0",textAlign:"center",color:"#9CA3AF",fontSize:13}}>
          No Action events recorded yet.
        </div>
      ) : (
        <div style={{height: ACTION_SUBTAGS.length * 38 + 60}}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data.map(d=>({...d, value:d[metric]}))}
              layout="vertical"
              margin={{left:8,right:36,top:6,bottom:6}}
              barCategoryGap="28%"
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" horizontal={false} />
              <XAxis type="number" tick={{fontSize:11,fill:TEXT_MUTED}} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="subtag" width={182} tick={{fontSize:11.5,fill:TEXT_MAIN}} axisLine={false} tickLine={false} />
              <Tooltip content={<SubtagTooltip prefix={cfg.prefix} />} />
              <Bar dataKey="value" radius={[0,6,6,0]} maxBarSize={20}>
                {data.map((entry,i)=>(
                  <Cell key={i} fill={SUBTAG_COLORS[entry.subtag]||"#E0E0E0"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div style={{display:"flex",gap:10,flexWrap:"wrap",marginTop:12}}>
        {ACTION_SUBTAGS.map(st=>(
          <div key={st} style={{display:"flex",alignItems:"center",gap:5,fontSize:11,color:TEXT_MUTED}}>
            <div style={{width:9,height:9,borderRadius:2,flexShrink:0,
              background:SUBTAG_COLORS[st],border:`1px solid ${SUBTAG_COLORS_BORDER[st]}`}} />
            {st}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Connection Status Badge ──────────────────────────────────────────────────

function ConnBadge({ status }) {
  const cfg = {
    live:  { label:"● Live",  bg:"#D1FAE5", color:"#065F46", border:"#6EE7B7" },
    demo:  { label:"◎ Demo",  bg:"#FEF3C7", color:"#92400E", border:"#FCD34D" },
    error: { label:"✕ Error", bg:"#FEE2E2", color:"#991B1B", border:"#FCA5A5" },
  }[status] || { label:"…", bg:"#F3F4F6", color:"#6B7280", border:"#E5E7EB" };

  return (
    <span style={{
      display:"inline-flex", alignItems:"center",
      padding:"3px 10px", borderRadius:20,
      background:cfg.bg, color:cfg.color,
      fontSize:11, fontWeight:600, border:`1px solid ${cfg.border}`,
      fontFamily:FONT,
    }}>
      {cfg.label}
    </span>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ChapterTracker() {
  const [events, setEvents]         = useState(supabase ? [] : DEMO_EVENTS);
  const [members, setMembers]       = useState(supabase ? {} : DEMO_MEMBERS);
  const [loading, setLoading]       = useState(!!supabase);
  const [connStatus, setConnStatus] = useState(supabase ? "connecting" : "demo");
  const [tab, setTab]               = useState("overview");
  const [metric, setMetric]         = useState("avgAttendees");
  const [activeTags, setActiveTags] = useState([...TAGS]);
  const [summaryMetrics, setSummaryMetrics]               = useState(["totalEvents"]);
  const [chapterSummaryMetrics, setChapterSummaryMetrics] = useState(["totalEvents"]);
  const [selChapter, setSelChapter] = useState("Manchester");
  const [evtMetric, setEvtMetric]       = useState("attendees");
  const [subtagMetric, setSubtagMetric] = useState("count");
  const [nextId, setNextId]             = useState(200);
  const [form, setForm]                 = useState({
    chapter:CHAPTERS[0], date:"", tag:TAGS[0], subtag:ACTION_SUBTAGS[0],
    attendees:"", emailsAdded:"", funding:"",
  });
  const [formError, setFormError]   = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // ── Load data from Supabase on mount ──────────────────────────────────────

  useEffect(() => {
    if (!supabase) return;

    async function loadData() {
      try {
        // Load events
        const { data: evtRows, error: evtErr } = await supabase
          .from("events")
          .select("*")
          .order("date", { ascending: false });

        if (evtErr) throw evtErr;

        // Load member counts
        const { data: memRows, error: memErr } = await supabase
          .from("member_counts")
          .select("chapter, count");

        if (memErr) throw memErr;

        setEvents((evtRows || []).map(rowToEvent));

        const memMap = {};
        (memRows || []).forEach(r => { memMap[r.chapter] = r.count; });
        // Fill any missing chapters with 0
        CHAPTERS.forEach(c => { if (!(c in memMap)) memMap[c] = 0; });
        setMembers(memMap);

        setConnStatus("live");
      } catch (err) {
        console.error("Supabase load error:", err);
        setEvents(DEMO_EVENTS);
        setMembers(DEMO_MEMBERS);
        setConnStatus("error");
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  // ── Add event ──────────────────────────────────────────────────────────────

  const addEvent = async () => {
    if (!form.date)      { setFormError("Please select a date."); return; }
    if (!form.attendees) { setFormError("Please enter attendee count."); return; }
    setFormError("");

    const newEvent = {
      chapter:     form.chapter,
      date:        form.date,
      tag:         form.tag,
      subtag:      form.tag === "Action" ? form.subtag : null,
      attendees:   +form.attendees   || 0,
      emailsAdded: +form.emailsAdded || 0,
      funding:     +form.funding     || 0,
    };

    if (supabase && connStatus === "live") {
      const { data, error } = await supabase
        .from("events")
        .insert([{
          chapter:      newEvent.chapter,
          date:         newEvent.date,
          tag:          newEvent.tag,
          subtag:       newEvent.subtag,
          attendees:    newEvent.attendees,
          emails_added: newEvent.emailsAdded,
          funding:      newEvent.funding,
        }])
        .select()
        .single();

      if (error) {
        setFormError("Failed to save to database. Event added locally only.");
        setEvents(prev => [...prev, { ...newEvent, id: nextId }]);
        setNextId(n => n + 1);
      } else {
        setEvents(prev => [...prev, rowToEvent(data)]);
      }
    } else {
      setEvents(prev => [...prev, { ...newEvent, id: nextId }]);
      setNextId(n => n + 1);
    }

    setForm(f => ({...f, date:"", attendees:"", emailsAdded:"", funding:""}));
    setSuccessMsg(`Event added for ${form.chapter}.`);
    setTimeout(() => setSuccessMsg(""), 3000);
  };

  // ── Update member count ────────────────────────────────────────────────────

  const updateMember = async (chapter, count) => {
    setMembers(m => ({...m, [chapter]: count}));

    if (supabase && connStatus === "live") {
      await supabase
        .from("member_counts")
        .upsert({ chapter, count }, { onConflict: "chapter" });
    }
  };

  // ── Tag toggle logic ──────────────────────────────────────────────────────

  const toggleTag = (tag) => {
    setActiveTags(prev => {
      if (prev.includes(tag)) {
        if (prev.length === 1) return prev;
        return prev.filter(t => t !== tag);
      }
      return [...prev, tag];
    });
  };
  const selectAllTags  = () => setActiveTags([...TAGS]);
  const allTagsActive  = activeTags.length === TAGS.length;

  // ── Metric toggle logic ───────────────────────────────────────────────────

  const toggleSummaryMetric = (key) => {
    setSummaryMetrics(prev =>
      prev.includes(key)
        ? prev.length === 1 ? prev : prev.filter(k => k !== key)
        : [...prev, key]
    );
  };

  const toggleChapterSummaryMetric = (key) => {
    setChapterSummaryMetrics(prev =>
      prev.includes(key)
        ? prev.length === 1 ? prev : prev.filter(k => k !== key)
        : [...prev, key]
    );
  };

  // ── Stats computation ─────────────────────────────────────────────────────

  const computeStats = (tagSet) =>
    CHAPTERS.map(c => {
      const evts = events.filter(e => e.chapter === c && tagSet.includes(e.tag));
      const n = evts.length;
      const avg = key => n ? Math.round(evts.reduce((s,e)=>s+(e[key]||0),0)/n*10)/10 : 0;
      return {
        chapter:c, totalEvents:n,
        members:members[c]||0,
        avgAttendees:avg("attendees"),
        avgEmails:avg("emailsAdded"),
        avgFunding:avg("funding"),
      };
    });

  const overviewStats = useMemo(()=>computeStats([...TAGS]),  [events, members]);
  const filteredStats = useMemo(()=>computeStats(activeTags), [events, members, activeTags]);

  // ── Chapter events (defined before subtag memos that use it) ──────────────

  const chapterEvents = useMemo(()=>
    events.filter(e=>e.chapter===selChapter)
          .sort((a,b)=>new Date(b.date)-new Date(a.date)),
    [events, selChapter]);

  // ── Subtag stats ──────────────────────────────────────────────────────────

  const computeSubtagStats = (pool) =>
    ACTION_SUBTAGS.map(st => {
      const stEvts = pool.filter(e => e.tag === "Action" && e.subtag === st);
      const n = stEvts.length;
      const avg = key => n ? Math.round(stEvts.reduce((s,e)=>s+(e[key]||0),0)/n*10)/10 : 0;
      return { subtag:st, count:n, avgAttendees:avg("attendees"), avgEmails:avg("emailsAdded"), avgFunding:avg("funding") };
    });

  const overviewSubtagData = useMemo(()=>computeSubtagStats(events),                                       [events]);
  const filteredSubtagData = useMemo(()=>computeSubtagStats(events.filter(e=>activeTags.includes(e.tag))), [events, activeTags]);
  const chapterSubtagData  = useMemo(()=>computeSubtagStats(chapterEvents),                                [chapterEvents]);

  // ── Monthly summary data for line chart ───────────────────────────────────

  const monthlyData = useMemo(() => {
    const monthSet = new Set(events.map(e => e.date.slice(0,7)));
    return [...monthSet].sort().map(ym => {
      const mo = events.filter(e => e.date.startsWith(ym));
      const n  = mo.length;
      return {
        month:          formatMonthLabel(ym),
        totalEvents:    n,
        totalAttendees: mo.reduce((s,e)=>s+e.attendees, 0),
        totalEmails:    mo.reduce((s,e)=>s+e.emailsAdded, 0),
        avgFunding:     n ? Math.round(mo.reduce((s,e)=>s+e.funding,0)/n) : 0,
      };
    });
  }, [events]);

  const chapterMonthlyData = useMemo(() => {
    const chEvts = events.filter(e => e.chapter === selChapter);
    if (!chEvts.length) return [];
    const monthSet = new Set(chEvts.map(e => e.date.slice(0,7)));
    return [...monthSet].sort().map(ym => {
      const mo = chEvts.filter(e => e.date.startsWith(ym));
      const n  = mo.length;
      return {
        month:          formatMonthLabel(ym),
        totalEvents:    n,
        totalAttendees: mo.reduce((s,e)=>s+e.attendees, 0),
        totalEmails:    mo.reduce((s,e)=>s+e.emailsAdded, 0),
        avgFunding:     n ? Math.round(mo.reduce((s,e)=>s+e.funding,0)/n) : 0,
      };
    });
  }, [events, selChapter]);

  // ── Active configs / chart data ───────────────────────────────────────────

  const activeMetricCfg    = CHAPTER_METRICS.find(m=>m.key===metric);
  const activeEvtMetricCfg = EVENT_METRICS.find(m=>m.key===evtMetric);
  const byTypeBarColor     = activeTags.length===1 ? TAG_COLORS[activeTags[0]] : activeMetricCfg.color;
  const overviewChartData  = overviewStats.map(d=>({chapter:d.chapter, value:d[metric]}));
  const filteredChartData  = filteredStats.map(d=>({chapter:d.chapter, value:d[metric]}));
  const eventChartData     = chapterEvents.map(e=>({...e, label:e.date}));

  // ── Loading screen ────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div style={{fontFamily:FONT,minHeight:"100vh",background:"#F7F5FF",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:16}}>
        <div style={{
          width:40,height:40,borderRadius:"50%",
          border:"4px solid #DDD6FE",borderTopColor:PURPLE,
          animation:"spin 0.8s linear infinite",
        }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        <p style={{color:TEXT_MUTED,fontSize:14,margin:0}}>Connecting to database…</p>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div style={{fontFamily:FONT,minHeight:"100vh",background:"#F7F5FF",color:TEXT_MAIN}}>

      {/* ── Header ── */}
      <div style={{
        background:"linear-gradient(135deg,#EDE9FE 0%,#E0F2FE 100%)",
        padding:"22px 32px", borderBottom:`1px solid #DDD6FE`,
        display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:12,
      }}>
        <div>
          <h1 style={{margin:0,fontSize:24,fontWeight:800,color:PURPLE,letterSpacing:-0.5}}>
            Chapter Tracker
          </h1>
          <p style={{margin:"4px 0 0",fontSize:13,color:TEXT_MUTED}}>
            Organisation-wide chapter performance dashboard
          </p>
        </div>
        <ConnBadge status={connStatus} />
      </div>

      {/* ══════════════════════ SUMMARY LINE CHART ══════════════════════ */}
      <div style={{padding:"20px 32px 0",background:"#FDFCFF",borderBottom:`1px solid ${BORDER}`}}>

        <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap",marginBottom:14}}>
          <span style={{fontSize:11,fontWeight:700,color:TEXT_MUTED,textTransform:"uppercase",letterSpacing:0.6,marginRight:4}}>
            Summary
          </span>
          {SUMMARY_METRICS.map(m=>{
            const active = summaryMetrics.includes(m.key);
            return (
              <button key={m.key} onClick={()=>toggleSummaryMetric(m.key)} style={{
                display:"flex",alignItems:"center",gap:5,
                padding:"5px 12px", borderRadius:16,
                border:`1.5px solid ${active ? m.color : BORDER}`,
                background: active ? m.color+"33" : "#fff",
                color: active ? TEXT_MAIN : TEXT_MUTED,
                fontSize:11, fontWeight:active?600:400,
                cursor:"pointer", transition:"all .15s", fontFamily:FONT,
              }}>
                <span style={{width:7,height:7,borderRadius:"50%",background:active?m.color:"#D1D5DB",display:"inline-block"}} />
                {m.label}
              </button>
            );
          })}
        </div>

        {monthlyData.length < 2 ? (
          <div style={{height:160,display:"flex",alignItems:"center",justifyContent:"center",color:"#9CA3AF",fontSize:13}}>
            Add events across multiple months to see the trend line.
          </div>
        ) : (
          <div style={{height:175}}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyData} margin={{left:0,right:24,top:10,bottom:4}}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F0EEF8" vertical={false} />
                <XAxis dataKey="month" tick={{fontSize:11,fill:TEXT_MUTED}} axisLine={false} tickLine={false} />
                <YAxis tick={{fontSize:11,fill:TEXT_MUTED}} axisLine={false} tickLine={false} width={36} />
                <Tooltip content={<SummaryTooltip />} />
                {SUMMARY_METRICS.filter(m=>summaryMetrics.includes(m.key)).map(m=>(
                  <Line
                    key={m.key}
                    type="monotone"
                    dataKey={m.key}
                    name={m.label}
                    stroke={m.color}
                    strokeWidth={2.5}
                    dot={{ r:4, fill:m.color, strokeWidth:0 }}
                    activeDot={{ r:6, strokeWidth:0 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* ── Tabs ── */}
      <div style={{
        display:"flex",gap:4,padding:"10px 24px",
        background:"#fff",borderBottom:`1px solid #EDE9FE`,
        position:"sticky",top:0,zIndex:10,
        boxShadow:"0 1px 4px rgba(0,0,0,0.04)",
      }}>
        <TabBtn label="Chapter Comparison" active={tab==="overview"} onClick={()=>setTab("overview")} />
        <TabBtn label="By Event Type"      active={tab==="byType"}   onClick={()=>setTab("byType")}   />
        <TabBtn label="Chapter Activity"   active={tab==="events"}   onClick={()=>setTab("events")}   />
        <TabBtn label="Manage Data"        active={tab==="manage"}   onClick={()=>setTab("manage")}   />
      </div>

      {/* ── Main content ── */}
      <div style={{padding:"22px 32px",maxWidth:1200}}>

        {/* ════════════════════════ OVERVIEW TAB ════════════════════════ */}
        {tab==="overview" && (
          <div>
            <div style={cardStyle}>
              <p style={sectionLabel}>Select Metric</p>
              <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:22}}>
                {CHAPTER_METRICS.map(m=>(
                  <MetricPill key={m.key} cfg={m} active={metric===m.key} onClick={()=>setMetric(m.key)} />
                ))}
              </div>
              <p style={{fontSize:13,color:TEXT_MUTED,margin:"0 0 18px"}}>
                Showing <strong style={{color:TEXT_MAIN}}>{activeMetricCfg.label}</strong> across all {CHAPTERS.length} chapters — all event types
              </p>
              <HorizontalChart
                data={overviewChartData}
                nameKey="chapter"
                valueKey="value"
                barColor={activeMetricCfg.color}
                prefix={activeMetricCfg.prefix}
              />
            </div>
            <SubtagChartCard
              data={overviewSubtagData}
              metric={subtagMetric}
              onMetricChange={setSubtagMetric}
              title="Action Subtag Breakdown — All Chapters"
            />
          </div>
        )}

        {/* ════════════════════ BY EVENT TYPE TAB ════════════════════════ */}
        {tab==="byType" && (
          <div>
            <div style={cardStyle}>
              <p style={sectionLabel}>Event Types — select any combination</p>
              <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center",marginBottom:22}}>
                {TAGS.map(t=>(
                  <TagToggleBtn
                    key={t}
                    tag={t}
                    active={activeTags.includes(t)}
                    onClick={()=>toggleTag(t)}
                  />
                ))}
                {!allTagsActive && (
                  <button onClick={selectAllTags} style={{
                    padding:"6px 12px", borderRadius:20, border:`1.5px dashed ${BORDER}`,
                    background:"transparent", color:TEXT_MUTED,
                    fontSize:11, cursor:"pointer", fontFamily:FONT,
                  }}>
                    Select all
                  </button>
                )}
              </div>

              <p style={sectionLabel}>Metric</p>
              <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:22}}>
                {CHAPTER_METRICS.filter(m=>m.key!=="members").map(m=>(
                  <MetricPill key={m.key} cfg={m} active={metric===m.key} onClick={()=>setMetric(m.key)} />
                ))}
              </div>

              <div style={{display:"flex",gap:8,alignItems:"center",marginBottom:16,flexWrap:"wrap"}}>
                <span style={{fontSize:13,color:TEXT_MUTED}}>
                  Showing <strong style={{color:TEXT_MAIN}}>{activeMetricCfg.label}</strong> for{" "}
                </span>
                {activeTags.map(t=><TagPill key={t} tag={t} small />)}
                {allTagsActive && <span style={{fontSize:12,color:TEXT_MUTED}}>— all event types</span>}
              </div>

              <HorizontalChart
                data={filteredChartData}
                nameKey="chapter"
                valueKey="value"
                barColor={byTypeBarColor}
                prefix={activeMetricCfg.prefix}
              />
            </div>
            <SubtagChartCard
              data={filteredSubtagData}
              metric={subtagMetric}
              onMetricChange={setSubtagMetric}
              title={`Action Subtag Breakdown — ${activeTags.includes("Action") ? "Filtered Selection" : "Action not in current filter"}`}
            />
          </div>
        )}

        {/* ════════════════════ CHAPTER ACTIVITY TAB ════════════════════════ */}
        {tab==="events" && (
          <div>

            {/* Chapter line chart */}
            <div style={cardStyle}>
              <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",flexWrap:"wrap",gap:12,marginBottom:14}}>
                <div>
                  <p style={{...sectionLabel,marginBottom:6}}>Monthly Summary</p>
                  <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
                    {SUMMARY_METRICS.map(m=>{
                      const active = chapterSummaryMetrics.includes(m.key);
                      return (
                        <button key={m.key} onClick={()=>toggleChapterSummaryMetric(m.key)} style={{
                          display:"flex",alignItems:"center",gap:5,
                          padding:"5px 11px", borderRadius:16,
                          border:`1.5px solid ${active ? m.color : BORDER}`,
                          background: active ? m.color+"33" : "#fff",
                          color: active ? TEXT_MAIN : TEXT_MUTED,
                          fontSize:11, fontWeight:active?600:400,
                          cursor:"pointer", transition:"all .15s", fontFamily:FONT,
                        }}>
                          <span style={{width:7,height:7,borderRadius:"50%",background:active?m.color:"#D1D5DB",display:"inline-block"}} />
                          {m.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div style={{minWidth:200}}>
                  <label style={labelStyle}>Chapter</label>
                  <select
                    value={selChapter}
                    onChange={e=>setSelChapter(e.target.value)}
                    style={{...inputStyle,width:"auto",paddingRight:28,cursor:"pointer"}}
                  >
                    {CHAPTERS.map(c=><option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              {chapterMonthlyData.length < 2 ? (
                <div style={{height:160,display:"flex",alignItems:"center",justifyContent:"center",color:"#9CA3AF",fontSize:13}}>
                  {chapterEvents.length===0
                    ? <>No events recorded for <strong style={{marginLeft:4}}>{selChapter}</strong> yet.</>
                    : <>Add events across multiple months to see the trend line for {selChapter}.</>}
                </div>
              ) : (
                <div style={{height:185}}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chapterMonthlyData} margin={{left:0,right:24,top:10,bottom:4}}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#F0EEF8" vertical={false} />
                      <XAxis dataKey="month" tick={{fontSize:11,fill:TEXT_MUTED}} axisLine={false} tickLine={false} />
                      <YAxis tick={{fontSize:11,fill:TEXT_MUTED}} axisLine={false} tickLine={false} width={36} />
                      <Tooltip content={<SummaryTooltip />} />
                      {SUMMARY_METRICS.filter(m=>chapterSummaryMetrics.includes(m.key)).map(m=>(
                        <Line
                          key={m.key}
                          type="monotone"
                          dataKey={m.key}
                          name={m.label}
                          stroke={m.color}
                          strokeWidth={2.5}
                          dot={{ r:4, fill:m.color, strokeWidth:0 }}
                          activeDot={{ r:6, strokeWidth:0 }}
                        />
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div style={cardStyle}>
              <div style={{display:"flex",alignItems:"flex-end",gap:20,marginBottom:22,flexWrap:"wrap"}}>
                <div style={{minWidth:200}}>
                  <label style={labelStyle}>Chapter</label>
                  <select
                    value={selChapter}
                    onChange={e=>setSelChapter(e.target.value)}
                    style={{...inputStyle,width:"auto",paddingRight:28,cursor:"pointer"}}
                  >
                    {CHAPTERS.map(c=><option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Chart Metric</label>
                  <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                    {EVENT_METRICS.map(m=>(
                      <MetricPill key={m.key} cfg={m} active={evtMetric===m.key} onClick={()=>setEvtMetric(m.key)} />
                    ))}
                  </div>
                </div>
              </div>

              <div style={{display:"flex",gap:14,marginBottom:18,flexWrap:"wrap"}}>
                {TAGS.map(t=>(
                  <div key={t} style={{display:"flex",alignItems:"center",gap:6,fontSize:12,color:TEXT_MUTED}}>
                    <div style={{width:11,height:11,borderRadius:3,background:TAG_COLORS[t],border:`1px solid ${TAG_COLORS_BORDER[t]}`}} />
                    {t}
                  </div>
                ))}
              </div>

              {chapterEvents.length===0 ? (
                <div style={{padding:"48px 0",textAlign:"center",color:"#9CA3AF",fontSize:14}}>
                  No events recorded for <strong>{selChapter}</strong> yet.
                  <br />Add events in the <em>Manage Data</em> tab.
                </div>
              ) : (
                <>
                  <p style={{fontSize:13,color:TEXT_MUTED,margin:"0 0 16px"}}>
                    {chapterEvents.length} event{chapterEvents.length!==1?"s":""} for <strong style={{color:TEXT_MAIN}}>{selChapter}</strong>
                    {" — "}bars coloured by event type, sorted newest first
                  </p>
                  <HorizontalChart
                    data={eventChartData}
                    nameKey="label"
                    valueKey={evtMetric}
                    barColor="#C4B5FD"
                    prefix={activeEvtMetricCfg.prefix}
                    perCell
                    height={Math.max(chapterEvents.length*46+70,200)}
                  />
                </>
              )}
            </div>

            <SubtagChartCard
              data={chapterSubtagData}
              metric={subtagMetric}
              onMetricChange={setSubtagMetric}
              title={`Action Subtag Breakdown — ${selChapter}`}
            />

            {chapterEvents.length>0 && (
              <div style={cardStyle}>
                <p style={{...sectionLabel,marginBottom:14}}>{selChapter} — Event Log</p>
                <div style={{overflowX:"auto"}}>
                  <table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
                    <thead>
                      <tr style={{borderBottom:`2px solid ${PURPLE_LIGHT}`}}>
                        {["Date","Type","Subtag","Attendees","Emails Added","HQ Funding"].map(h=>(
                          <th key={h} style={{textAlign:"left",padding:"8px 14px",color:TEXT_MUTED,fontWeight:600,fontSize:11,textTransform:"uppercase",letterSpacing:0.4}}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {chapterEvents.map(e=>(
                        <tr key={e.id} style={{borderBottom:`1px solid #F3F4F6`,background:TAG_COLORS_LIGHT[e.tag]||"#fff"}}>
                          <td style={{padding:"10px 14px",color:TEXT_MAIN,fontWeight:500}}>{e.date}</td>
                          <td style={{padding:"10px 14px"}}><TagPill tag={e.tag} small /></td>
                          <td style={{padding:"10px 14px"}}>
                            {e.subtag
                              ? <span style={{display:"inline-block",padding:"2px 7px",borderRadius:12,fontSize:10,fontWeight:500,
                                  background:SUBTAG_COLORS[e.subtag]||"#eee",border:`1px solid ${SUBTAG_COLORS_BORDER[e.subtag]||"#ccc"}`,color:TEXT_MAIN}}>
                                  {e.subtag}
                                </span>
                              : <span style={{color:"#D1D5DB",fontSize:11}}>—</span>}
                          </td>
                          <td style={{padding:"10px 14px",color:TEXT_MAIN}}>{e.attendees}</td>
                          <td style={{padding:"10px 14px",color:TEXT_MAIN}}>{e.emailsAdded}</td>
                          <td style={{padding:"10px 14px",color:TEXT_MAIN}}>£{e.funding}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ════════════════════ MANAGE DATA TAB ════════════════════════ */}
        {tab==="manage" && (
          <div>
            {connStatus === "error" && (
              <div style={{background:"#FEF3C7",border:"1px solid #FCD34D",borderRadius:12,padding:"14px 18px",marginBottom:18,fontSize:13,color:"#92400E"}}>
                <strong>⚠ Database connection failed.</strong> Events and member counts are saved locally for this session only.
                Check your Supabase URL and API key in the environment variables.
              </div>
            )}
            {connStatus === "demo" && (
              <div style={{background:"#EFF6FF",border:"1px solid #BFDBFE",borderRadius:12,padding:"14px 18px",marginBottom:18,fontSize:13,color:"#1E40AF"}}>
                <strong>ℹ Demo mode.</strong> No database is connected — data resets when you refresh the page.
                Follow the setup guide to connect Supabase and save data permanently.
              </div>
            )}

            {/* Add event form */}
            <div style={cardStyle}>
              <p style={{...sectionLabel,marginBottom:18}}>Add New Event</p>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))",gap:14,marginBottom:18}}>
                <div>
                  <label style={labelStyle}>Chapter</label>
                  <select value={form.chapter} onChange={e=>setForm(f=>({...f,chapter:e.target.value}))} style={inputStyle}>
                    {CHAPTERS.map(c=><option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Date</label>
                  <input type="date" value={form.date} onChange={e=>setForm(f=>({...f,date:e.target.value}))} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Event Type</label>
                  <select value={form.tag} onChange={e=>setForm(f=>({...f,tag:e.target.value}))} style={inputStyle}>
                    {TAGS.map(t=><option key={t}>{t}</option>)}
                  </select>
                </div>
                {form.tag==="Action" && (
                  <div>
                    <label style={labelStyle}>Action Subtag</label>
                    <select value={form.subtag} onChange={e=>setForm(f=>({...f,subtag:e.target.value}))} style={inputStyle}>
                      {ACTION_SUBTAGS.map(s=><option key={s}>{s}</option>)}
                    </select>
                  </div>
                )}
                <div>
                  <label style={labelStyle}>Attendees</label>
                  <input type="number" min="0" value={form.attendees} placeholder="0"
                    onChange={e=>setForm(f=>({...f,attendees:e.target.value}))} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Emails Added to List</label>
                  <input type="number" min="0" value={form.emailsAdded} placeholder="0"
                    onChange={e=>setForm(f=>({...f,emailsAdded:e.target.value}))} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>HQ Funding (£)</label>
                  <input type="number" min="0" value={form.funding} placeholder="0"
                    onChange={e=>setForm(f=>({...f,funding:e.target.value}))} style={inputStyle} />
                </div>
              </div>
              {formError && (
                <p style={{color:"#DC2626",fontSize:13,margin:"0 0 10px",background:"#FFF5F5",padding:"8px 12px",borderRadius:8,border:"1px solid #FECACA"}}>{formError}</p>
              )}
              {successMsg && (
                <p style={{color:"#059669",fontSize:13,margin:"0 0 10px",background:"#F0FFF7",padding:"8px 12px",borderRadius:8,border:"1px solid #A7F3D0"}}>{successMsg}</p>
              )}
              <button onClick={addEvent} style={{
                padding:"10px 26px",background:PURPLE,color:"#fff",border:"none",
                borderRadius:9,fontSize:13,fontWeight:600,cursor:"pointer",
                fontFamily:FONT, boxShadow:"0 2px 8px rgba(91,33,182,0.2)",
              }}>+ Add Event</button>
            </div>

            {/* Member counts */}
            <div style={cardStyle}>
              <p style={{...sectionLabel,marginBottom:14}}>Member Counts by Chapter</p>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))",gap:10}}>
                {CHAPTERS.map(c=>(
                  <div key={c} style={{display:"flex",alignItems:"center",gap:10,
                    background:"#FAFBFF",borderRadius:8,padding:"8px 12px",border:`1px solid ${BORDER}`}}>
                    <label style={{...labelStyle,margin:0,flex:1,textTransform:"none",letterSpacing:0,fontSize:12,fontWeight:500,color:TEXT_MAIN}}>{c}</label>
                    <input
                      type="number" min="0" value={members[c]||0}
                      onChange={e=>updateMember(c, +e.target.value||0)}
                      style={{...inputStyle,width:72,padding:"5px 8px",fontSize:12,textAlign:"right"}}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* All events table */}
            <div style={cardStyle}>
              <p style={{...sectionLabel,marginBottom:14}}>All Events ({events.length} total)</p>
              <div style={{maxHeight:360,overflowY:"auto",borderRadius:8,border:`1px solid ${BORDER}`}}>
                <table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
                  <thead style={{position:"sticky",top:0,zIndex:2}}>
                    <tr style={{background:PURPLE_LIGHT,borderBottom:`2px solid #DDD6FE`}}>
                      {["Chapter","Date","Type","Attendees","Emails","Funding"].map(h=>(
                        <th key={h} style={{textAlign:"left",padding:"9px 14px",color:PURPLE,fontWeight:700,fontSize:11,textTransform:"uppercase",letterSpacing:0.4}}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[...events].sort((a,b)=>new Date(b.date)-new Date(a.date)).map(e=>(
                      <tr key={e.id} style={{borderBottom:`1px solid #F9FAFB`}}>
                        <td style={{padding:"9px 14px",fontWeight:500,color:TEXT_MAIN}}>{e.chapter}</td>
                        <td style={{padding:"9px 14px",color:TEXT_MUTED}}>{e.date}</td>
                        <td style={{padding:"9px 14px"}}><TagPill tag={e.tag} small /></td>
                        <td style={{padding:"9px 14px",color:TEXT_MAIN}}>{e.attendees}</td>
                        <td style={{padding:"9px 14px",color:TEXT_MAIN}}>{e.emailsAdded}</td>
                        <td style={{padding:"9px 14px",color:TEXT_MAIN}}>£{e.funding}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
