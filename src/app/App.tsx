import { useState, useRef } from "react";
import {
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
import {
  LayoutDashboard,
  Briefcase,
  Target,
  User,
  Bell,
  Search,
  ChevronRight,
  MapPin,
  Clock,
  Star,
  Zap,
  ArrowUpRight,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  Award,
  Filter,
  ExternalLink,
  Linkedin,
  BarChart2,
  RefreshCcw,
  ChevronDown,
  Upload,
  FileText,
  X,
  Plus,
  Mail,
  Phone,
  GraduationCap,
  Building2,
  SortAsc,
} from "lucide-react";

// ─── Data ────────────────────────────────────────────────────────────────────

const marketDemandData = [
  { month: "Jan", listings: 1240 },
  { month: "Feb", listings: 1380 },
  { month: "Mar", listings: 1520 },
  { month: "Apr", listings: 1390 },
  { month: "May", listings: 1680 },
  { month: "Jun", listings: 1920 },
  { month: "Jul", listings: 2100 },
];

const topSkillsData = [
  { skill: "Python", demand: 94 },
  { skill: "SQL", demand: 88 },
  { skill: "Machine Learning", demand: 82 },
  { skill: "Data Analysis", demand: 79 },
  { skill: "Cloud (AWS/GCP)", demand: 73 },
  { skill: "React / Next.js", demand: 68 },
  { skill: "Communication", demand: 65 },
];

const skillGaps = [
  { skill: "Machine Learning", gap: 25, userLevel: 55, required: 80, priority: "high" as const, courses: 14 },
  { skill: "SQL Advanced", gap: 15, userLevel: 70, required: 85, priority: "high" as const, courses: 8 },
  { skill: "Data Visualization", gap: 15, userLevel: 60, required: 75, priority: "medium" as const, courses: 11 },
  { skill: "Communication", gap: 10, userLevel: 75, required: 85, priority: "medium" as const, courses: 6 },
  { skill: "Cloud Platforms", gap: 20, userLevel: 40, required: 60, priority: "low" as const, courses: 19 },
];

const jobRecommendations = [
  {
    id: 1,
    title: "Data Analyst",
    company: "Grab",
    location: "Kuala Lumpur, MY",
    type: "Full-time",
    salary: "MYR 4,500 – 6,500",
    matchScore: 92,
    tags: ["Python", "SQL", "Tableau"],
    posted: "2h ago",
    source: "linkedin" as const,
    logo: "G",
    logoColor: "#00B14F",
  },
  {
    id: 2,
    title: "Junior Data Scientist",
    company: "Maybank",
    location: "Kuala Lumpur, MY",
    type: "Full-time",
    salary: "MYR 5,000 – 7,000",
    matchScore: 87,
    tags: ["Python", "ML", "Statistics"],
    posted: "5h ago",
    source: "jobstreet" as const,
    logo: "M",
    logoColor: "#D97706",
  },
  {
    id: 3,
    title: "Business Intelligence Analyst",
    company: "AirAsia",
    location: "Sepang, MY",
    type: "Hybrid",
    salary: "MYR 4,000 – 5,800",
    matchScore: 81,
    tags: ["SQL", "Power BI", "Excel"],
    posted: "1d ago",
    source: "linkedin" as const,
    logo: "A",
    logoColor: "#DC2626",
  },
  {
    id: 4,
    title: "ML Engineer (Graduate)",
    company: "Shopee",
    location: "Singapore / Remote",
    type: "Full-time",
    salary: "SGD 4,200 – 5,500",
    matchScore: 74,
    tags: ["PyTorch", "Python", "MLOps"],
    posted: "2d ago",
    source: "jobstreet" as const,
    logo: "S",
    logoColor: "#EA580C",
  },
  {
    id: 5,
    title: "Product Analyst",
    company: "Axiata Digital",
    location: "Kuala Lumpur, MY",
    type: "Full-time",
    salary: "MYR 3,800 – 5,200",
    matchScore: 69,
    tags: ["SQL", "Google Analytics", "A/B Testing"],
    posted: "3d ago",
    source: "linkedin" as const,
    logo: "AX",
    logoColor: "#1D4ED8",
  },
  {
    id: 6,
    title: "Research Data Analyst",
    company: "PETRONAS",
    location: "Kuala Lumpur, MY",
    type: "Full-time",
    salary: "MYR 4,200 – 5,600",
    matchScore: 63,
    tags: ["Python", "R", "Statistics"],
    posted: "4d ago",
    source: "jobstreet" as const,
    logo: "P",
    logoColor: "#059669",
  },
];

const navItems = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "jobs", label: "Job Matches", icon: Briefcase },
  { id: "skills", label: "Skill Analysis", icon: Target },
  { id: "profile", label: "My Profile", icon: User },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function matchColor(score: number) {
  if (score >= 85) return { text: "#059669", bg: "#D1FAE5", border: "#A7F3D0" };
  if (score >= 70) return { text: "#D97706", bg: "#FEF3C7", border: "#FDE68A" };
  return { text: "#64748B", bg: "#F1F5F9", border: "#E2E8F0" };
}

function priorityColor(p: "high" | "medium" | "low") {
  if (p === "high") return "#EF4444";
  if (p === "medium") return "#F59E0B";
  return "#94A3B8";
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  delta,
  positive,
  mono,
}: {
  label: string;
  value: string;
  delta?: string;
  positive?: boolean;
  mono?: boolean;
}) {
  return (
    <div className="bg-card border border-border rounded-xl p-5 flex flex-col gap-2 hover:shadow-sm transition-shadow">
      <span className="text-xs font-medium text-muted-foreground uppercase tracking-widest">{label}</span>
      <span
        className="text-2xl font-bold text-foreground"
        style={mono ? { fontFamily: "'DM Mono', monospace" } : {}}
      >
        {value}
      </span>
      {delta && (
        <div className={`flex items-center gap-1 text-xs font-medium ${positive ? "text-emerald-600" : "text-slate-500"}`}>
          {positive && <ArrowUpRight size={12} />}
          {delta}
        </div>
      )}
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-card border border-border rounded-lg px-3 py-2 text-xs shadow-lg">
        <p className="text-muted-foreground mb-1">{label}</p>
        {payload.map((p: any, i: number) => (
          <p key={i} className="font-semibold" style={{ color: p.color, fontFamily: "'DM Mono', monospace" }}>
            {p.name}: {p.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

// ─── Dashboard ────────────────────────────────────────────────────────────────

function ScoreDial({ score }: { score: number }) {
  const circumference = 2 * Math.PI * 52;
  const offset = circumference - (score / 100) * circumference;
  const color = score >= 80 ? "#059669" : score >= 60 ? "#1E3A8A" : "#F59E0B";

  return (
    <div className="relative flex items-center justify-center" style={{ width: 140, height: 140 }}>
      <svg width={140} height={140} className="-rotate-90">
        <circle cx={70} cy={70} r={52} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={10} />
        <circle
          cx={70} cy={70} r={52} fill="none"
          stroke={color} strokeWidth={10} strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold" style={{ fontFamily: "'DM Mono', monospace", color }}>
          {score}
        </span>
        <span className="text-[10px] font-semibold tracking-widest text-muted-foreground uppercase mt-0.5">Score</span>
      </div>
    </div>
  );
}

function GapBar({ item }: { item: typeof skillGaps[0] }) {
  const color = priorityColor(item.priority);
  const pct = (item.userLevel / item.required) * 100;

  return (
    <div className="py-3 border-b border-border last:border-0">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-medium text-foreground">{item.skill}</span>
        <div className="flex items-center gap-2">
          <span
            className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-sm"
            style={{ color, backgroundColor: color + "18" }}
          >
            {item.priority}
          </span>
          <span className="text-[10px] text-muted-foreground" style={{ fontFamily: "'DM Mono', monospace" }}>
            {item.userLevel} / {item.required}
          </span>
        </div>
      </div>
      <div className="relative h-2 bg-muted rounded-full overflow-hidden">
        <div
          className="absolute left-0 top-0 h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
      <div className="flex items-center justify-between mt-1">
        <span className="text-[10px] text-muted-foreground">Your level</span>
        <span className="text-[10px] text-muted-foreground flex items-center gap-1">
          <BookOpen size={9} /> {item.courses} courses available
        </span>
      </div>
    </div>
  );
}

function DashboardView() {
  return (
    <div className="space-y-6">
      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard label="Employability Score" value="78" delta="+4 pts this week" positive mono />
        <StatCard label="Job Matches" value="142" delta="+23 new today" positive />
        <StatCard label="Skills Matched" value="12 / 18" delta="2 gaps closed this month" positive />
      </div>

      {/* Main row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Score dial */}
        <div className="bg-card border border-border rounded-xl p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Employability Score</h3>
            <span className="text-[10px] text-muted-foreground bg-muted px-2 py-1 rounded-sm">Data Science Track</span>
          </div>
          <div className="flex items-center justify-center">
            <ScoreDial score={78} />
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { label: "Skills", val: "82" },
              { label: "Experience", val: "71" },
              { label: "Education", val: "88" },
            ].map((s) => (
              <div key={s.label} className="bg-muted rounded-md p-2">
                <div className="text-base font-bold text-foreground" style={{ fontFamily: "'DM Mono', monospace" }}>
                  {s.val}
                </div>
                <div className="text-[10px] text-muted-foreground">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Skill gap bars */}
        <div className="bg-card border border-border rounded-xl p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Skill Gap Priority</h3>
            <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-sm inline-block" style={{ backgroundColor: "#EF4444" }} />High
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-sm inline-block" style={{ backgroundColor: "#F59E0B" }} />Medium
              </span>
            </div>
          </div>
          <div className="flex-1">
            {skillGaps.map((item) => (
              <GapBar key={item.skill} item={item} />
            ))}
          </div>
          <button className="w-full py-2 bg-primary/8 hover:bg-primary/12 text-primary text-xs font-semibold rounded-lg border border-primary/20 transition-colors">
            Generate Learning Plan
          </button>
        </div>

        {/* In-demand skills */}
        <div className="bg-card border border-border rounded-xl p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Most In-Demand Skills</h3>
            <span className="text-[10px] text-muted-foreground">% of job listings</span>
          </div>
          <div className="flex flex-col gap-2.5 flex-1 justify-center">
            {topSkillsData.map((entry) => {
              const barColor = entry.demand >= 80 ? "#1E3A8A" : entry.demand >= 70 ? "#3B82F6" : "#CBD5E1";
              const textColor = entry.demand >= 80 ? "#1E3A8A" : entry.demand >= 70 ? "#3B82F6" : "#94A3B8";
              return (
                <div key={entry.skill} className="flex items-center gap-3">
                  <span className="text-[11px] text-muted-foreground w-28 flex-shrink-0 truncate">{entry.skill}</span>
                  <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${entry.demand}%`, backgroundColor: barColor }}
                    />
                  </div>
                  <span
                    className="text-[10px] font-bold w-7 text-right flex-shrink-0"
                    style={{ fontFamily: "'DM Mono', monospace", color: textColor }}
                  >
                    {entry.demand}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Top job matches preview */}
      <div className="bg-card border border-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-foreground">Top Job Matches</h3>
          <button className="text-[11px] text-primary hover:text-primary/70 flex items-center gap-1 font-medium transition-colors">
            View all <ChevronRight size={11} />
          </button>
        </div>
        <div className="space-y-2">
          {jobRecommendations.slice(0, 4).map((job, idx) => {
            const mc = matchColor(job.matchScore);
            return (
              <div key={job.id} className="flex items-center gap-4 px-3 py-2.5 rounded-lg hover:bg-muted/60 transition-colors cursor-pointer group">
                <span className="text-[11px] text-muted-foreground w-4 text-center" style={{ fontFamily: "'DM Mono', monospace" }}>
                  {idx + 1}
                </span>
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0"
                  style={{ backgroundColor: job.logoColor + "18", color: job.logoColor }}
                >
                  {job.logo}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors truncate">{job.title}</p>
                  <p className="text-[10px] text-muted-foreground">{job.company} · {job.location}</p>
                </div>
                <div
                  className="flex items-center gap-1 px-2 py-1 rounded-md text-xs font-bold"
                  style={{ color: mc.text, backgroundColor: mc.bg, border: `1px solid ${mc.border}` }}
                >
                  <Zap size={9} />
                  <span style={{ fontFamily: "'DM Mono', monospace" }}>{job.matchScore}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── Job Matches ──────────────────────────────────────────────────────────────

const ROLE_FILTERS = ["All Roles", "Data Analyst", "Data Scientist", "ML Engineer", "Business Analyst", "Product Analyst"];
const SORT_OPTIONS = ["Match Score", "Posted Date", "Salary"];
const SOURCE_FILTERS = ["All Sources", "LinkedIn", "Jobstreet"];

function JobCard({ job, rank }: { job: typeof jobRecommendations[0]; rank: number }) {
  const [saved, setSaved] = useState(false);
  const mc = matchColor(job.matchScore);

  return (
    <div className="bg-card border border-border rounded-xl p-5 hover:shadow-md transition-all group cursor-pointer flex gap-4">
      {/* Rank */}
      <div className="flex flex-col items-center pt-1 gap-2 flex-shrink-0 w-6">
        <span className="text-xs font-bold text-muted-foreground" style={{ fontFamily: "'DM Mono', monospace" }}>
          #{rank}
        </span>
        <div className="w-px flex-1 bg-border" />
      </div>

      {/* Logo */}
      <div
        className="w-11 h-11 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5"
        style={{ backgroundColor: job.logoColor + "18", color: job.logoColor }}
      >
        {job.logo}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                {job.title}
              </h4>
              <ExternalLink size={11} className="text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">{job.company}</p>
          </div>

          {/* Match badge */}
          <div
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold flex-shrink-0"
            style={{ color: mc.text, backgroundColor: mc.bg, border: `1px solid ${mc.border}` }}
          >
            <Zap size={11} />
            <span style={{ fontFamily: "'DM Mono', monospace" }}>{job.matchScore}%</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 mt-2.5 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1"><MapPin size={10} /> {job.location}</span>
          <span className="flex items-center gap-1"><Clock size={10} /> {job.type}</span>
          <span className="flex items-center gap-1 font-semibold text-foreground" style={{ fontFamily: "'DM Mono', monospace" }}>
            {job.salary}
          </span>
        </div>

        <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
          <div className="flex flex-wrap gap-1.5">
            {job.tags.map((tag) => (
              <span key={tag} className="px-2 py-0.5 rounded-sm bg-muted text-muted-foreground text-[10px] font-medium">
                {tag}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            <span className={`text-[10px] font-medium flex items-center gap-1 ${job.source === "linkedin" ? "text-[#0a66c2]" : "text-[#EA580C]"}`}>
              {job.source === "linkedin" ? <Linkedin size={10} /> : <BarChart2 size={10} />}
              {job.source === "linkedin" ? "LinkedIn" : "Jobstreet"}
            </span>
            <span className="text-[10px] text-muted-foreground">{job.posted}</span>
            <button
              onClick={(e) => { e.stopPropagation(); setSaved(!saved); }}
              className={`transition-colors ${saved ? "text-amber-500" : "text-muted-foreground hover:text-amber-500"}`}
            >
              <Star size={13} fill={saved ? "currentColor" : "none"} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function JobsView() {
  const [roleFilter, setRoleFilter] = useState("All Roles");
  const [sourceFilter, setSourceFilter] = useState("All Sources");
  const [sortBy, setSortBy] = useState("Match Score");
  const [searchTerm, setSearchTerm] = useState("");

  const filtered = jobRecommendations
    .filter((j) => {
      if (sourceFilter === "LinkedIn") return j.source === "linkedin";
      if (sourceFilter === "Jobstreet") return j.source === "jobstreet";
      return true;
    })
    .filter((j) => {
      if (roleFilter === "All Roles") return true;
      return j.title.toLowerCase().includes(roleFilter.toLowerCase().split(" ")[0]);
    })
    .filter((j) =>
      searchTerm === "" ||
      j.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      j.company.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === "Match Score") return b.matchScore - a.matchScore;
      if (sortBy === "Posted Date") return a.posted.localeCompare(b.posted);
      return 0;
    });

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-lg font-bold text-foreground">Job Matches</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Ranked by hybrid algorithm — 60% Weighted Skill Score + 40% Cosine Similarity
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-card border border-border px-3 py-1.5 rounded-lg">
          <RefreshCcw size={11} />
          Last crawled 14 min ago
        </div>
      </div>

      {/* Score legend */}
      <div className="flex items-center gap-4 text-[11px]">
        <span className="text-muted-foreground font-medium">Match color:</span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: "#D1FAE5", border: "1px solid #A7F3D0" }} />
          <span className="text-emerald-700 font-semibold">≥85% Strong match</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: "#FEF3C7", border: "1px solid #FDE68A" }} />
          <span className="text-amber-700 font-semibold">70–84% Moderate</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: "#F1F5F9", border: "1px solid #E2E8F0" }} />
          <span className="text-slate-500 font-semibold">&lt;70% Low</span>
        </span>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-48">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            className="w-full bg-card border border-border rounded-lg pl-8 pr-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/40 transition-colors"
            placeholder="Search jobs, companies..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Role filter */}
        <div className="relative">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="appearance-none bg-card border border-border rounded-lg pl-3 pr-7 py-2 text-xs text-foreground focus:outline-none focus:border-primary/40 cursor-pointer"
          >
            {ROLE_FILTERS.map((r) => <option key={r}>{r}</option>)}
          </select>
          <Filter size={11} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        </div>

        {/* Source filter */}
        <div className="relative">
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="appearance-none bg-card border border-border rounded-lg pl-3 pr-7 py-2 text-xs text-foreground focus:outline-none focus:border-primary/40 cursor-pointer"
          >
            {SOURCE_FILTERS.map((s) => <option key={s}>{s}</option>)}
          </select>
          <ChevronDown size={11} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        </div>

        {/* Sort */}
        <div className="relative">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="appearance-none bg-card border border-border rounded-lg pl-3 pr-7 py-2 text-xs text-foreground focus:outline-none focus:border-primary/40 cursor-pointer"
          >
            {SORT_OPTIONS.map((s) => <option key={s}>{s}</option>)}
          </select>
          <SortAsc size={11} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        </div>
      </div>

      {/* Count */}
      <p className="text-[11px] text-muted-foreground">
        Showing <span className="font-semibold text-foreground">{filtered.length}</span> matches
      </p>

      {/* Ranked list */}
      <div className="space-y-3">
        {filtered.map((job, idx) => (
          <JobCard key={job.id} job={job} rank={idx + 1} />
        ))}
        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground bg-card border border-border rounded-xl">
            <AlertCircle size={32} className="mb-3 opacity-30" />
            <p className="text-sm">No jobs match your current filters.</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Skill Analysis ───────────────────────────────────────────────────────────

function SkillsView() {
  const [targetRole, setTargetRole] = useState("Data Scientist");
  const roles = ["Data Scientist", "ML Engineer", "Product Analyst", "Data Engineer", "Business Analyst"];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-lg font-bold text-foreground">Skill Gap Analysis</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Compare your skills against target role requirements</p>
        </div>
        <div className="relative">
          <select
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            className="appearance-none bg-card border border-border rounded-lg pl-3 pr-8 py-2 text-xs text-foreground focus:outline-none focus:border-primary/40 cursor-pointer"
          >
            {roles.map((r) => <option key={r}>{r}</option>)}
          </select>
          <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        </div>
      </div>

      {/* Gap bars full detail */}
      <div className="bg-card border border-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-foreground">Gap Priority List</h3>
          <div className="flex items-center gap-4 text-[10px]">
            {[{ label: "High", color: "#EF4444" }, { label: "Medium", color: "#F59E0B" }, { label: "Low", color: "#94A3B8" }].map(({ label, color }) => (
              <span key={label} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: color }} />
                <span className="text-muted-foreground">{label} priority</span>
              </span>
            ))}
          </div>
        </div>
        <div className="space-y-0">
          {skillGaps.map((item) => (
            <GapBar key={item.skill} item={item} />
          ))}
        </div>
        <div className="mt-4 bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 flex items-start gap-3">
          <Award size={15} className="text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-amber-300">Close 3 high-priority gaps to reach a 90+ score</p>
            <p className="text-[11px] text-amber-400/70 mt-0.5">
              Machine Learning and SQL Advanced appear in 78% of your matched job listings.
            </p>
          </div>
        </div>
      </div>

      {/* Skill cards */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-sm font-semibold text-foreground mb-4">Your Skill Profile</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {[
            { name: "Python", level: 85, status: "strong" as const },
            { name: "SQL", level: 70, status: "moderate" as const },
            { name: "Pandas / NumPy", level: 80, status: "strong" as const },
            { name: "React.js", level: 80, status: "strong" as const },
            { name: "Data Visualization", level: 60, status: "gap" as const },
            { name: "Machine Learning", level: 55, status: "gap" as const },
            { name: "Excel / Sheets", level: 90, status: "strong" as const },
            { name: "Communication", level: 75, status: "moderate" as const },
          ].map((s) => {
            const barColor = s.status === "strong" ? "#10B981" : s.status === "gap" ? "#EF4444" : "#F59E0B";
            return (
              <div key={s.name} className="bg-muted/60 rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-foreground">{s.name}</span>
                  {s.status === "strong" ? (
                    <CheckCircle2 size={12} className="text-emerald-500" />
                  ) : s.status === "gap" ? (
                    <AlertCircle size={12} className="text-red-400" />
                  ) : (
                    <div className="w-2 h-2 rounded-full bg-amber-400" />
                  )}
                </div>
                <div className="h-1.5 bg-border rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${s.level}%`, backgroundColor: barColor }} />
                </div>
                <span className="text-[10px] text-muted-foreground mt-1 block" style={{ fontFamily: "'DM Mono', monospace" }}>
                  {s.level}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── Profile ──────────────────────────────────────────────────────────────────

const INITIAL_EXTRACTED_SKILLS = [
  "Python", "SQL", "Pandas", "NumPy", "Scikit-learn",
  "React.js", "Git", "Tableau", "Excel", "Data Visualization",
  "Statistical Analysis", "Machine Learning",
];

type ResumeStatus = "idle" | "uploading" | "parsing" | "done" | "error";

function ProfileView() {
  const [resumeStatus, setResumeStatus] = useState<ResumeStatus>("idle");
  const [resumeFile, setResumeFile] = useState<string | null>(null);
  const [extractedSkills, setExtractedSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState("");
  const [manualSkills, setManualSkills] = useState([
    "Python", "SQL", "React.js", "Pandas", "NumPy",
    "Excel", "Git", "Tableau", "Communication", "Critical Thinking",
    "Data Viz", "Agile",
  ]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (file: File) => {
    if (!file) return;
    setResumeFile(file.name);
    setResumeStatus("uploading");

    setTimeout(() => {
      setResumeStatus("parsing");
      setTimeout(() => {
        setResumeStatus("done");
        setExtractedSkills(INITIAL_EXTRACTED_SKILLS);
      }, 1800);
    }, 1000);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  };

  const removeExtracted = (skill: string) =>
    setExtractedSkills((prev) => prev.filter((s) => s !== skill));

  const addExtracted = () => {
    const trimmed = newSkill.trim();
    if (trimmed && !extractedSkills.includes(trimmed)) {
      setExtractedSkills((prev) => [...prev, trimmed]);
      setNewSkill("");
    }
  };

  const removeManual = (skill: string) =>
    setManualSkills((prev) => prev.filter((s) => s !== skill));

  const statusConfig: Record<ResumeStatus, { label: string; color: string; icon: JSX.Element }> = {
    idle: { label: "", color: "", icon: <></> },
    uploading: { label: "Uploading...", color: "text-primary", icon: <Upload size={13} className="animate-bounce" /> },
    parsing: { label: "Parsing resume with NLP...", color: "text-amber-600", icon: <RefreshCcw size={13} className="animate-spin" /> },
    done: { label: "Parse complete — review and edit extracted skills below", color: "text-emerald-600", icon: <CheckCircle2 size={13} /> },
    error: { label: "Parse failed — please try again", color: "text-red-500", icon: <AlertCircle size={13} /> },
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <h2 className="text-lg font-bold text-foreground">My Profile</h2>

      {/* Identity */}
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-start gap-5">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary font-bold text-xl flex-shrink-0">
            AZ
          </div>
          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h3 className="text-base font-bold text-foreground">Ahmad Zulkifli</h3>
              <div className="space-y-1.5 mt-2">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Mail size={11} />
                  <span>ahmad.zulkifli@graduate.um.edu.my</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Phone size={11} />
                  <span>+60 12-345 6789</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <MapPin size={11} />
                  <span>Kuala Lumpur, Malaysia</span>
                </div>
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1.5">
                <GraduationCap size={11} />
                <span className="font-medium text-foreground">Bachelor of Computer Science (Data Science)</span>
              </div>
              <p className="text-xs text-muted-foreground ml-4">Universiti Malaya · Expected Dec 2025</p>
              <div className="flex items-center gap-2 text-xs text-muted-foreground mt-2 mb-1.5">
                <Building2 size={11} />
                <span className="font-medium text-foreground">Internship — Tenaga Nasional Berhad</span>
              </div>
              <p className="text-xs text-muted-foreground ml-4">Data Analytics Intern · Jun – Aug 2024</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-border">
          {["Open to Work", "Data Science Track", "Fresh Graduate", "Hybrid / Remote"].map((tag) => (
            <span key={tag} className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-primary/8 text-primary border border-primary/20">
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Resume upload */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-sm font-semibold text-foreground mb-3">Resume</h3>

        {resumeStatus === "idle" ? (
          <div
            className="border-2 border-dashed border-border rounded-xl p-8 flex flex-col items-center gap-3 cursor-pointer hover:border-primary/40 hover:bg-muted/30 transition-all"
            onClick={() => fileInputRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
          >
            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
              <Upload size={20} className="text-muted-foreground" />
            </div>
            <div className="text-center">
              <p className="text-sm font-semibold text-foreground">Drop your resume here</p>
              <p className="text-xs text-muted-foreground mt-1">PDF, DOCX up to 5MB · or <span className="text-primary underline">browse files</span></p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
            />
          </div>
        ) : (
          <div className="space-y-3">
            {/* File info */}
            <div className="flex items-center gap-3 p-3 bg-muted rounded-lg border border-border">
              <FileText size={18} className="text-primary flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-foreground truncate">{resumeFile}</p>
                <div className={`flex items-center gap-1.5 mt-0.5 text-[11px] font-medium ${statusConfig[resumeStatus].color}`}>
                  {statusConfig[resumeStatus].icon}
                  {statusConfig[resumeStatus].label}
                </div>
              </div>
              {resumeStatus === "done" && (
                <button
                  onClick={() => { setResumeStatus("idle"); setResumeFile(null); setExtractedSkills([]); }}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Parse progress bar */}
            {(resumeStatus === "uploading" || resumeStatus === "parsing") && (
              <div className="h-1 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-700"
                  style={{ width: resumeStatus === "uploading" ? "35%" : "80%" }}
                />
              </div>
            )}
          </div>
        )}

        {/* Extracted skills */}
        {resumeStatus === "done" && extractedSkills.length > 0 && (
          <div className="mt-4 pt-4 border-t border-border">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-xs font-semibold text-foreground">Extracted Skills</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  Review and edit — the parser may not always be perfect
                </p>
              </div>
              <span className="text-[10px] text-muted-foreground bg-muted px-2 py-1 rounded-sm" style={{ fontFamily: "'DM Mono', monospace" }}>
                {extractedSkills.length} skills
              </span>
            </div>

            <div className="flex flex-wrap gap-2 mb-3">
              {extractedSkills.map((s) => (
                <span
                  key={s}
                  className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 group/chip"
                >
                  {s}
                  <button
                    onClick={() => removeExtracted(s)}
                    className="text-emerald-500 hover:text-emerald-800 transition-colors"
                  >
                    <X size={10} />
                  </button>
                </span>
              ))}
            </div>

            {/* Add a skill */}
            <div className="flex gap-2">
              <input
                className="flex-1 bg-muted border border-border rounded-lg px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/40 transition-colors"
                placeholder="Add a missing skill..."
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addExtracted()}
              />
              <button
                onClick={addExtracted}
                className="flex items-center gap-1.5 bg-primary hover:bg-primary/90 text-white text-xs font-semibold px-3 py-2 rounded-lg transition-colors"
              >
                <Plus size={12} /> Add
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Manual skills */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-sm font-semibold text-foreground mb-1">Skills Profile</h3>
        <p className="text-[11px] text-muted-foreground mb-3">These are used for job matching and gap analysis</p>
        <div className="flex flex-wrap gap-2 mb-3">
          {manualSkills.map((s) => (
            <span
              key={s}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg bg-secondary text-secondary-foreground border border-primary/15 hover:bg-primary/10 transition-colors"
            >
              <CheckCircle2 size={10} className="text-emerald-500" />
              {s}
              <button
                onClick={() => removeManual(s)}
                className="text-muted-foreground hover:text-foreground transition-colors ml-0.5"
              >
                <X size={9} />
              </button>
            </span>
          ))}
        </div>
      </div>

      {/* Career target */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-sm font-semibold text-foreground mb-3">Career Preferences</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            { label: "Target Role", value: "Data Scientist" },
            { label: "Preferred Industry", value: "Technology / Fintech" },
            { label: "Location", value: "Kuala Lumpur, MY" },
            { label: "Expected Salary", value: "MYR 5,000 – 7,000" },
            { label: "Work Arrangement", value: "Hybrid" },
            { label: "Open To", value: "Full-time · Contract" },
          ].map((f) => (
            <div key={f.label} className="bg-muted/60 rounded-lg px-3 py-2.5">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">{f.label}</p>
              <p className="text-xs font-semibold text-foreground">{f.value}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Root App ─────────────────────────────────────────────────────────────────

export default function App() {
  const [activeNav, setActiveNav] = useState("dashboard");
  const [notifOpen, setNotifOpen] = useState(false);

  const views: Record<string, JSX.Element> = {
    dashboard: <DashboardView />,
    jobs: <JobsView />,
    skills: <SkillsView />,
    profile: <ProfileView />,
  };

  const pageTitle: Record<string, string> = {
    dashboard: "Dashboard",
    jobs: "Job Matches",
    skills: "Skill Analysis",
    profile: "My Profile",
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      {/* Sidebar */}
      <aside className="w-56 flex-shrink-0 bg-sidebar border-r border-sidebar-border flex flex-col">
        {/* Logo */}
        <div className="px-5 py-5 border-b border-sidebar-border">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-sidebar-primary flex items-center justify-center">
              <Zap size={14} className="text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-sidebar-foreground leading-none">CareerIQ</p>
              <p className="text-[9px] text-sidebar-foreground/40 mt-0.5 tracking-wider">ANALYTICS PLATFORM</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 px-2 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveNav(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
                  active
                    ? "bg-sidebar-primary/20 text-sidebar-primary"
                    : "text-sidebar-foreground/50 hover:text-sidebar-foreground hover:bg-sidebar-accent"
                }`}
              >
                <Icon size={15} />
                {item.label}
                {item.id === "jobs" && (
                  <span
                    className="ml-auto text-[9px] font-bold bg-sidebar-primary text-white px-1.5 py-0.5 rounded-sm"
                    style={{ fontFamily: "'DM Mono', monospace" }}
                  >
                    142
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Score badge */}
        <div className="px-4 pb-4">
          <div className="bg-sidebar-accent rounded-xl p-4 border border-sidebar-border">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-semibold text-sidebar-foreground/50 uppercase tracking-widest">Employability</span>
              <span className="text-[10px] text-emerald-400 font-semibold">↑ +4</span>
            </div>
            <div className="text-3xl font-bold text-sidebar-primary" style={{ fontFamily: "'DM Mono', monospace" }}>78</div>
            <div className="h-1 bg-sidebar-border rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-sidebar-primary rounded-full" style={{ width: "78%" }} />
            </div>
            <p className="text-[10px] text-sidebar-foreground/40 mt-1.5">Data Science Track</p>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <header className="flex items-center justify-between px-6 py-3.5 border-b border-border flex-shrink-0 bg-background/80 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <h1 className="text-base font-bold text-foreground">{pageTitle[activeNav]}</h1>
            {activeNav === "dashboard" && (
              <span className="text-[10px] text-muted-foreground bg-muted px-2 py-1 rounded-sm hidden md:block">
                Welcome back, Ahmad
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="relative hidden md:block">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                className="bg-muted border border-border rounded-lg pl-8 pr-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/40 w-52 transition-colors"
                placeholder="Search jobs, skills..."
              />
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative w-8 h-8 flex items-center justify-center rounded-lg bg-muted hover:bg-muted/80 transition-colors text-muted-foreground hover:text-foreground"
              >
                <Bell size={15} />
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-primary rounded-full" />
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-full mt-2 w-72 bg-popover border border-border rounded-xl shadow-xl z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-border">
                    <p className="text-xs font-semibold text-foreground">Notifications</p>
                  </div>
                  {[
                    { icon: Briefcase, msg: "23 new job matches found today", time: "2m ago", color: "#1E3A8A" },
                    { icon: CheckCircle2, msg: "Your employability score increased by 4 pts", time: "1h ago", color: "#10B981" },
                    { icon: AlertCircle, msg: "ML skill gap detected — 14 courses available", time: "3h ago", color: "#F59E0B" },
                  ].map((n, i) => {
                    const Icon = n.icon;
                    return (
                      <div key={i} className="flex items-start gap-3 px-4 py-3 hover:bg-muted/60 transition-colors cursor-pointer border-b border-border last:border-0">
                        <Icon size={14} style={{ color: n.color }} className="flex-shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <p className="text-[11px] text-foreground leading-relaxed">{n.msg}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">{n.time}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs cursor-pointer">
              AZ
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto px-6 py-6">
          {views[activeNav]}
        </main>
      </div>
    </div>
  );
}
