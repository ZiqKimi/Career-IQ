import { useEffect, useState, useRef } from "react";
import { LoginView } from "./components/LoginView";
import {
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line,
  CartesianGrid,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import {
  LayoutDashboard,
  Briefcase,
  Target,
  User,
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
  TrendingUp,
  LogOut,
} from "lucide-react";
import {
  AuthApiError,
  getCurrentUser,
  getProfile,
  logout,
  saveProfile as saveUserProfile,
  type AuthUser,
  type PersonalInformation,
  type CareerPreferences,
  type UserProfile,
} from "./auth";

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
  { skill: "Cloud", demand: 73 },
];

const skillGaps = [
  { skill: "Machine Learning", gap: 25, userLevel: 55, required: 80, priority: "high" as const, courses: 14 },
  { skill: "SQL Advanced", gap: 15, userLevel: 70, required: 85, priority: "high" as const, courses: 8 },
  { skill: "Data Visualization", gap: 15, userLevel: 60, required: 75, priority: "medium" as const, courses: 11 },
  { skill: "Communication", gap: 10, userLevel: 75, required: 85, priority: "medium" as const, courses: 6 },
  { skill: "Cloud Platforms", gap: 20, userLevel: 40, required: 60, priority: "low" as const, courses: 19 },
];

const navItems = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "jobs", label: "Job Matches", icon: Briefcase },
  { id: "skills", label: "Skill Analysis", icon: Target },
  { id: "profile", label: "My Profile", icon: User },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

const PROFILE_SKILLS_STORAGE_KEY = "careeriq.profileSkills";
const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

type LearningResource = {
  title: string;
  url: string;
};

type SkillGapResult = {
  skill_name: string;
  current_level: number;
  required_level: number;
  priority: "High" | "Medium" | "Low";
  courses_available: number;
  learning_resources: LearningResource[];
};

function readProfileSkills(): string[] {
  try {
    const storedSkills = window.localStorage.getItem(PROFILE_SKILLS_STORAGE_KEY);
    const parsedSkills: unknown = storedSkills ? JSON.parse(storedSkills) : [];
    return Array.isArray(parsedSkills)
      ? parsedSkills.filter((skill): skill is string => typeof skill === "string")
      : [];
  } catch {
    return [];
  }
}

function writeProfileSkills(skills: string[]) {
  try {
    window.localStorage.setItem(PROFILE_SKILLS_STORAGE_KEY, JSON.stringify(skills));
  } catch {
    // Continue using in-memory profile skills when browser storage is unavailable.
  }
}

function matchColor(score: number) {
  if (score >= 85) return { text: "#059669", bg: "#D1FAE5", border: "#A7F3D0" };
  if (score >= 70) return { text: "#A66F00", bg: "#FFF3C4", border: "#F4D77A" };
  return { text: "#64748B", bg: "#F1F5F9", border: "#E2E8F0" };
}

function priorityColor(p: "high" | "medium" | "low") {
  if (p === "high") return "#B42318";
  if (p === "medium") return "#A66F00";
  return "#64748B";
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  delta,
  positive,
  mono,
  icon,
}: {
  label: string;
  value: string;
  delta?: string;
  positive?: boolean;
  mono?: boolean;
  icon?: JSX.Element;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40 sm:p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground">{label}</span>
        {icon && <span className="text-primary">{icon}</span>}
      </div>
      <span
        className="text-2xl font-bold text-foreground"
        style={mono ? { fontFamily: "'DM Mono', monospace" } : {}}
      >
        {value}
      </span>
      {delta && (
        <div className={`flex items-center gap-1 text-xs font-medium ${positive ? "text-emerald-700" : "text-muted-foreground"}`}>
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
  const color = score >= 80 ? "#059669" : score >= 60 ? "#087F72" : "#C9472C";

  return (
    <div className="relative flex items-center justify-center" style={{ width: 140, height: 140 }}>
      <svg width={140} height={140} className="-rotate-90">
        <circle cx={70} cy={70} r={52} fill="none" stroke="rgba(23,43,77,0.12)" strokeWidth={10} />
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
        <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Score</span>
      </div>
    </div>
  );
}

function GapBar({ item }: {
  item: typeof skillGaps[0] & { resources?: LearningResource[] };
}) {
  const color = priorityColor(item.priority);

  return (
    <div className="border-b border-border py-3 last:border-0">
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
      <div className="flex items-center justify-end mt-1">
        <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
          <BookOpen size={9} /> {item.courses} courses available
        </span>
      </div>
      {item.resources && item.resources.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {item.resources.map((resource) => (
            <a
              key={resource.url}
              href={resource.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${resource.title} in a new tab`}
              className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-[11px] font-medium text-primary transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {resource.title}
              <ExternalLink size={11} aria-hidden="true" />
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

type DashboardJobRow = {
  id: string | number;
  title: string;
  company: string;
  location: string;
  matchScore: number;
  logo: string;
  logoColor: string;
};

type JobListing = {
  id: string | number;
  title: string;
  company: string;
  location: string;
  type: string;
  salary: string;
  matchScore: number;
  tags: string[];
  posted: string;
  source: "hiredly" | "foundit";
  logo: string;
  logoColor: string;
  description: string;
  jobUrl?: string;
};

type RecommendationJob = {
  job_id: string;
  title: string;
  company: string;
  source: "Hiredly" | "Foundit";
  location: string;
  salary: string;
  required_skills: string[];
  description: string;
  job_type: string;
  match_score: number;
  weighted_skill_score: number;
  cosine_similarity: number;
  job_url?: string | null;
  date_posted?: string | null;
};

type RecommendationResponse = {
  jobs: RecommendationJob[];
  employability_score: number;
  weighted_skill_score: number;
  cosine_similarity: number;
  hiredly_count: number;
  foundit_count: number;
  source_warning?: string | null;
};

function companyLogoColor(company: string) {
  const colors = ["#087F72", "#A66F00", "#C9472C", "#5187D5", "#1C8297", "#6D5BB2"];
  const hash = [...company].reduce((value, character) => value + character.charCodeAt(0), 0);
  return colors[hash % colors.length];
}

function toJobListing(job: RecommendationJob): JobListing {
  return {
    id: job.job_id,
    title: job.title,
    company: job.company,
    location: job.location,
    type: job.job_type,
    salary: job.salary || "Salary not disclosed",
    matchScore: Math.round(job.match_score),
    tags: job.required_skills,
    posted: job.date_posted || "Recently listed",
    source: job.source === "Hiredly" ? "hiredly" : "foundit",
    logo: job.company.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase(),
    logoColor: companyLogoColor(job.company),
    description: job.description,
    jobUrl: job.job_url ?? undefined,
  };
}

function DashboardView({
  onRecommendationSummary,
}: {
  onRecommendationSummary: (summary: { employabilityScore: number; listingCount: number }) => void;
}) {
  const [dashboardJobs, setDashboardJobs] = useState<DashboardJobRow[]>([]);
  const [employabilityScore, setEmployabilityScore] = useState(0);
  const [weightedSkillScore, setWeightedSkillScore] = useState(0);
  const [cosineScore, setCosineScore] = useState(0);
  const [listingCount, setListingCount] = useState(0);
  const [recommendationStatus, setRecommendationStatus] = useState("loading");
  const [dashboardGaps, setDashboardGaps] = useState(() => skillGaps.slice(0, 4));

  useEffect(() => {
    let isCurrent = true;

    const loadDashboardData = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/recommend-jobs`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ skills: readProfileSkills() }),
        });
        if (!response.ok) {
          throw new Error(`Job recommendations request failed (${response.status})`);
        }
        const data = await response.json() as RecommendationResponse;
        if (isCurrent && Array.isArray(data.jobs)) {
          setEmployabilityScore(data.employability_score);
          setWeightedSkillScore(data.weighted_skill_score);
          setCosineScore(data.cosine_similarity);
          setListingCount(data.jobs.length);
          onRecommendationSummary({
            employabilityScore: data.employability_score,
            listingCount: data.jobs.length,
          });
          setDashboardJobs(data.jobs.slice(0, 4).map((job) => ({
            id: job.job_id,
            title: job.title,
            company: job.company,
            location: job.location,
            matchScore: Math.round(job.match_score),
            logo: job.company.trim().charAt(0).toUpperCase() || "J",
            logoColor: companyLogoColor(job.company),
          })));
          setRecommendationStatus("");
        }
      } catch (error) {
        if (isCurrent) {
          setRecommendationStatus(error instanceof Error ? error.message : "Unable to load job recommendations");
        }
      }

      try {
        const response = await fetch(`${API_BASE_URL}/api/skill-gap-analysis`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ user_skills: readProfileSkills(), target_role: "Data Scientist" }),
        });
        if (response.ok) {
          const data: Array<{
            skill_name: string;
            current_level: number;
            required_level: number;
            priority: "High" | "Medium" | "Low";
            courses_available: number;
          }> = await response.json();
          if (isCurrent && Array.isArray(data)) {
            setDashboardGaps(data.slice(0, 4).map((item) => ({
            skill: item.skill_name,
            gap: item.required_level - item.current_level,
            userLevel: item.current_level,
            required: item.required_level,
            priority: item.priority.toLowerCase() as "high" | "medium" | "low",
            courses: item.courses_available,
          })));
          }
        }
      } catch {
        // Keep the built-in gap preview when the API is unavailable.
      }
    };

    void loadDashboardData();
    return () => { isCurrent = false; };
  }, []);


  return (
    <div className="-m-4 min-h-full space-y-5 bg-background p-4 text-foreground sm:-m-6 sm:p-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard icon={<TrendingUp size={15} />} label="Employability Score" value={recommendationStatus ? "--" : `${Math.round(employabilityScore)}%`} delta="Average of your top 5 job matches" mono />
        <StatCard icon={<Briefcase size={15} />} label="Job Listings" value={recommendationStatus ? "--" : String(listingCount)} delta="Compared against your profile" />
        <StatCard icon={<Target size={15} />} label="Weighted Skill Match" value={recommendationStatus ? "--" : `${Math.round(weightedSkillScore)}%`} delta="Across your top 5 job matches" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-foreground">Employability Score</h3>
            <span className="rounded-md border border-primary/20 bg-primary/10 px-2 py-1 text-[10px] text-primary">Market-wide profile fit</span>
          </div>
          <div className="flex items-center justify-center py-1">
            <ScoreDial score={recommendationStatus ? 0 : Math.round(employabilityScore)} />
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { label: "Weighted skills", val: recommendationStatus ? "--" : `${Math.round(weightedSkillScore)}%` },
              { label: "Cosine fit", val: recommendationStatus ? "--" : `${Math.round(cosineScore)}%` },
              { label: "Listings", val: recommendationStatus ? "--" : String(listingCount) },
            ].map((metric) => (
              <div key={metric.label} className="rounded-lg border border-border bg-secondary/70 p-2">
                <div className="text-base font-bold text-foreground" style={{ fontFamily: "'DM Mono', monospace" }}>{metric.val}</div>
                <div className="text-[10px] text-muted-foreground">{metric.label}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-foreground">Skill Gap Priority</h3>
            <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-red-500" />High</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-accent" />Medium</span>
            </div>
          </div>
          <div className="flex-1">
            {dashboardGaps.map((item) => <GapBar key={item.skill} item={item} />)}
          </div>
        </section>

        <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-foreground">Most In-Demand Skills</h3>
            <span className="text-[10px] text-muted-foreground">% of job listings</span>
          </div>
          <div className="h-[215px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topSkillsData} layout="vertical" margin={{ top: 2, right: 12, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="demandBar" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#087F72" />
                    <stop offset="100%" stopColor="#32B8A8" />
                  </linearGradient>
                </defs>
                <XAxis type="number" domain={[0, 100]} hide />
                <YAxis
                  type="category"
                  dataKey="skill"
                  width={112}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748B", fontSize: 10 }}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(148,163,184,0.08)" }} />
                <Bar dataKey="demand" name="Demand" fill="url(#demandBar)" radius={[0, 5, 5, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">Top Job Matches</h3>
          <button className="flex items-center gap-1 text-[11px] font-medium text-primary transition-colors hover:text-primary/80">
            View all <ChevronRight size={12} />
          </button>
        </div>
        <div className="divide-y divide-slate-800">
          {recommendationStatus && (
            <p role={recommendationStatus === "loading" ? undefined : "alert"} className={`py-6 text-center text-xs ${recommendationStatus === "loading" ? "text-muted-foreground" : "text-red-700"}`}>
              {recommendationStatus === "loading" ? "Scoring job listings against your profile..." : recommendationStatus}
            </p>
          )}
          {dashboardJobs.map((job, index) => {
            const scoreClass = job.matchScore >= 85
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : job.matchScore >= 70
                ? "border-accent/25 bg-accent/10 text-accent"
                : "border-border bg-muted text-muted-foreground";
            return (
              <div key={job.id} className="group flex items-center gap-3 py-3 sm:gap-4">
                <span className="w-5 flex-shrink-0 text-center text-[11px] text-muted-foreground" style={{ fontFamily: "'DM Mono', monospace" }}>#{index + 1}</span>
                <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold" style={{ backgroundColor: `${job.logoColor}22`, color: job.logoColor }}>
                  {job.logo}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-foreground transition-colors group-hover:text-primary">{job.title}</p>
                  <p className="truncate text-[10px] text-muted-foreground">{job.company} · {job.location}</p>
                </div>
                <span className={`flex flex-shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-xs font-bold ${scoreClass}`}>
                  <Zap size={10} /> {job.matchScore}%
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

// ─── Job Matches ──────────────────────────────────────────────────────────────

const SOURCE_FILTERS = ["All Sources", "Hiredly", "Foundit"];
const JOB_DESCRIPTION_PREVIEW_WORDS = 120;

function JobCard({ job, rank }: { job: JobListing; rank: number }) {
  const [saved, setSaved] = useState(false);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const descriptionWords = job.description.trim().split(/\s+/);
  const hasLongDescription = descriptionWords.length > JOB_DESCRIPTION_PREVIEW_WORDS;
  const scoreStyle = job.matchScore >= 85
    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
    : job.matchScore >= 70
      ? "border-accent/30 bg-accent/10 text-accent"
      : "border-border bg-muted text-muted-foreground";

  return (
    <article className="group flex gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40 sm:p-5">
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
              {job.jobUrl ? (
                <a
                  href={job.jobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-bold text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {job.title}
                  <ExternalLink size={11} aria-hidden="true" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              ) : (
                <h4 className="text-sm font-bold text-foreground">{job.title}</h4>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">{job.company}</p>
          </div>

          {/* Match badge */}
          <div
            className={`flex flex-shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-bold ${scoreStyle}`}
          >
            <Zap size={11} />
            <span style={{ fontFamily: "'DM Mono', monospace" }}>{job.matchScore}%</span>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1"><MapPin size={10} /> {job.location}</span>
          <span className="flex items-center gap-1"><Clock size={10} /> {job.type}</span>
          <span className="flex items-center gap-1 font-semibold text-foreground" style={{ fontFamily: "'DM Mono', monospace" }}>
            {job.salary}
          </span>
        </div>

        {job.description && (
          <div className="mt-3">
            <p className="text-[11px] leading-5 text-secondary-foreground">
              {descriptionExpanded || !hasLongDescription
                ? job.description
                : `${descriptionWords.slice(0, JOB_DESCRIPTION_PREVIEW_WORDS).join(" ")}…`}
            </p>
            {hasLongDescription && (
              <button
                type="button"
                onClick={() => setDescriptionExpanded((expanded) => !expanded)}
                aria-expanded={descriptionExpanded}
                className="mt-1 text-[11px] font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {descriptionExpanded ? "See less" : "See more"}
              </button>
            )}
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          <div className="flex flex-wrap gap-1.5">
            {job.tags.map((tag) => (
              <span key={tag} className="rounded-md border border-border bg-muted px-2 py-1 text-[10px] font-medium text-secondary-foreground">
                {tag}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
              <span className={`flex items-center gap-1 text-[10px] font-medium ${
                job.source === "hiredly" ? "text-primary" : "text-accent"
              }`}>
              {job.source === "hiredly" ? <Building2 size={10} /> : <Briefcase size={10} />}
              {job.source === "hiredly" ? "Hiredly" : "Foundit"}
            </span>
            <span className="text-[10px] text-muted-foreground">{job.posted}</span>
            <button
              onClick={(e) => { e.stopPropagation(); setSaved(!saved); }}
              aria-label={saved ? "Unsave job" : "Save job"}
              className={`transition-colors ${saved ? "text-accent" : "text-muted-foreground hover:text-accent"}`}
            >
              <Star size={13} fill={saved ? "currentColor" : "none"} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

function JobsView() {
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [hiredlyCount, setHiredlyCount] = useState(0);
  const [founditCount, setFounditCount] = useState(0);
  const [sourceWarning, setSourceWarning] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [roleFilter, setRoleFilter] = useState("All Roles");
  const [sourceFilter, setSourceFilter] = useState("All Sources");
  const [sortDescending, setSortDescending] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    let isCurrentRequest = true;

    const fetchRecommendations = async () => {
      setIsLoading(true);
      setLoadError("");
      try {
        const response = await fetch(`${API_BASE_URL}/api/recommend-jobs`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ skills: readProfileSkills() }),
        });
        if (!response.ok) {
          throw new Error(`Job recommendations request failed (${response.status})`);
        }
        const data: RecommendationResponse = await response.json();
        if (isCurrentRequest) {
          setJobs(data.jobs.map(toJobListing));
          setHiredlyCount(data.hiredly_count);
          setFounditCount(data.foundit_count);
          setSourceWarning(data.source_warning ?? "");
        }
      } catch (error) {
        if (isCurrentRequest) {
          setJobs([]);
          setHiredlyCount(0);
          setFounditCount(0);
          setLoadError(error instanceof Error ? error.message : "Unable to load job recommendations");
        }
      } finally {
        if (isCurrentRequest) setIsLoading(false);
      }
    };

    void fetchRecommendations();
    return () => { isCurrentRequest = false; };
  }, []);

  const roleOptions = ["All Roles", ...new Set(jobs.map((job) => job.title))];
  const filtered = jobs
    .filter((j) => {
      if (sourceFilter === "Hiredly") return j.source === "hiredly";
      if (sourceFilter === "Foundit") return j.source === "foundit";
      return true;
    })
    .filter((j) => {
      if (roleFilter === "All Roles") return true;
      return j.title.toLowerCase().includes(roleFilter.toLowerCase());
    })
    .filter((j) =>
      searchTerm === "" ||
      j.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      j.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
      j.location.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      return (b.matchScore - a.matchScore) * (sortDescending ? 1 : -1);
    });

  return (
    <div className="-m-4 min-h-full space-y-5 bg-background p-4 text-foreground sm:-m-6 sm:p-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-bold text-foreground">Job Matches</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            IT roles from Hiredly and Foundit, ranked by your skills. Listings are refreshed every 30 minutes.
          </p>
        </div>
      </div>

      <p className="text-[11px] text-muted-foreground">
        {hiredlyCount} Hiredly and {founditCount} Foundit IT listing{hiredlyCount + founditCount === 1 ? "" : "s"}.
      </p>
      {sourceWarning && (
        <p role="status" className="rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-xs text-accent">
          {sourceWarning}
        </p>
      )}

      {/* Score legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-border bg-card px-3 py-2 text-[11px]">
        <span className="font-medium text-muted-foreground">Match score:</span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          <span className="font-semibold text-emerald-700">≥85% Strong match</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-accent" />
          <span className="font-semibold text-accent">70–84% Moderate</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground" />
          <span className="font-semibold text-muted-foreground">&lt;70% Low</span>
        </span>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-48">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            className="w-full rounded-lg border border-border bg-card py-2 pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary/60 focus:outline-none"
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
            className="appearance-none rounded-lg border border-border bg-card py-2 pl-3 pr-7 text-xs text-foreground focus:border-primary/60 focus:outline-none"
          >
            {roleOptions.map((role) => <option key={role}>{role}</option>)}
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

        <button
          type="button"
          onClick={() => setSortDescending((descending) => !descending)}
          className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-primary/50"
          aria-label={`Sort by match score ${sortDescending ? "descending" : "ascending"}`}
        >
          <SortAsc size={13} className={sortDescending ? "rotate-180" : ""} />
          Match Score
        </button>
      </div>

      {/* Count */}
      <p className="text-[11px] text-muted-foreground">
        Showing <span className="font-semibold text-foreground">{filtered.length}</span> of {jobs.length} available listings
      </p>

      {/* Ranked list */}
      <div className="space-y-3">
        {isLoading && (
          <p className="rounded-xl border border-border bg-card py-12 text-center text-sm text-muted-foreground">
            Ranking job listings against your profile...
          </p>
        )}
        {loadError && (
          <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 py-12 text-center text-sm text-red-300">
            {loadError}
          </p>
        )}
        {filtered.map((job, idx) => (
          <JobCard key={job.id} job={job} rank={idx + 1} />
        ))}
        {!isLoading && !loadError && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card py-16 text-muted-foreground">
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
  const [gapItems, setGapItems] = useState<SkillGapResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const roles = ["Data Scientist", "Data Analyst", "ML Engineer", "Product Analyst", "Data Engineer", "Business Analyst", "Software Engineer"];

  useEffect(() => {
    let isCurrentRequest = true;

    const fetchGapAnalysis = async () => {
      setIsLoading(true);
      setLoadError("");
      try {
        const response = await fetch(`${API_BASE_URL}/api/skill-gap-analysis`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ user_skills: readProfileSkills(), target_role: targetRole }),
        });
        if (!response.ok) {
          throw new Error(`Skill analysis request failed (${response.status})`);
        }
        const data: SkillGapResult[] = await response.json();
        if (isCurrentRequest) setGapItems(data);
      } catch (error) {
        if (isCurrentRequest) {
          setGapItems([]);
          setLoadError(error instanceof Error ? error.message : "Unable to load skill analysis");
        }
      } finally {
        if (isCurrentRequest) setIsLoading(false);
      }
    };

    fetchGapAnalysis();
    return () => { isCurrentRequest = false; };
  }, [targetRole]);

  const highPriorityCount = gapItems.filter((item) => item.priority === "High").length;
  const criticalSkills = gapItems
    .filter((item) => item.priority === "High")
    .slice(0, 2)
    .map((item) => item.skill_name)
    .join(" and ");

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
            {[{ label: "High", color: "#B42318" }, { label: "Medium", color: "#A66F00" }, { label: "Low", color: "#64748B" }].map(({ label, color }) => (
              <span key={label} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: color }} />
                <span className="text-muted-foreground">{label} priority</span>
              </span>
            ))}
          </div>
        </div>
        <div className="space-y-0">
          {isLoading ? (
            <p className="py-8 text-center text-xs text-muted-foreground">Loading skill gaps...</p>
          ) : loadError ? (
            <p className="py-8 text-center text-xs text-red-400">{loadError}</p>
          ) : gapItems.map((item) => (
            <GapBar
              key={item.skill_name}
              item={{
                skill: item.skill_name,
                gap: item.required_level - item.current_level,
                userLevel: item.current_level,
                required: item.required_level,
                priority: item.priority.toLowerCase() as "high" | "medium" | "low",
                courses: item.courses_available,
                resources: item.learning_resources,
              }}
            />
          ))}
        </div>
        <div className="mt-4 bg-accent/10 border border-accent/20 rounded-lg p-3 flex items-start gap-3">
          <Award size={15} className="text-accent flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-accent">
              {`${highPriorityCount} high-priority ${highPriorityCount === 1 ? "skill" : "skills"} to strengthen`}
            </p>
            <p className="text-[11px] text-accent/80 mt-0.5">
              {criticalSkills || "Your profile currently has no high-priority gaps for this role."}
            </p>
          </div>
        </div>
      </div>

      {/* Skill cards */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-sm font-semibold text-foreground mb-4">Your Skill Profile</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {gapItems.map((item) => {
            const s = {
              name: item.skill_name,
              level: item.current_level,
              status: item.current_level >= item.required_level
                ? "strong" as const
                : item.current_level >= item.required_level - 10
                  ? "moderate" as const
                  : "gap" as const,
            };
            return (
              <div key={s.name} className="bg-muted/60 rounded-lg p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-foreground">{s.name}</span>
                  {s.status === "strong" ? (
                    <CheckCircle2 size={12} className="text-emerald-500" />
                  ) : s.status === "gap" ? (
                    <AlertCircle size={12} className="text-red-400" />
                  ) : (
                    <div className="w-2 h-2 rounded-full bg-accent" />
                  )}
                </div>
                <span className="text-[10px] text-muted-foreground mt-2 block" style={{ fontFamily: "'DM Mono', monospace" }}>
                  Current level: {s.level}%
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

type ResumeStatus = "idle" | "uploading" | "parsing" | "done" | "error";

function ProfileView({ user, token }: { user: AuthUser; token: string }) {
  const [resumeStatus, setResumeStatus] = useState<ResumeStatus>("idle");
  const [resumeFile, setResumeFile] = useState<string | null>(null);
  const [resumeError, setResumeError] = useState("");
  const [extractedSkills, setExtractedSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState("");
  const [manualSkills, setManualSkills] = useState<string[]>(readProfileSkills);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => writeProfileSkills(manualSkills), [manualSkills]);

  // Edit Profile States
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileData, setProfileData] = useState<PersonalInformation>({
    name: user.full_name,
    email: user.email,
    phone: "",
    location: "",
    degree: "",
    university: "",
    gradDate: "",
    internshipRole: "",
    internshipCompany: "",
    internshipDuration: "",
  });

  // Edit Preferences States
  const [isEditingPreferences, setIsEditingPreferences] = useState(false);
  const [preferencesData, setPreferencesData] = useState<CareerPreferences>({
    targetRole: "Data Scientist",
    industry: "Technology / Fintech",
    location: "Kuala Lumpur, MY",
    expectedSalary: "MYR 5,000 – 7,000",
    workArrangement: "Hybrid",
    openTo: "Full-time · Contract",
  });
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setProfileLoaded(false);
    setProfileError("");
    getProfile(token)
      .then((profile) => {
        if (!cancelled) {
          setProfileData(profile.personal_information);
          setPreferencesData(profile.career_preferences);
          setProfileLoaded(true);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setProfileError(error instanceof Error ? error.message : "Unable to load your profile.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function persistProfile() {
    setProfileSaving(true);
    setProfileError("");
    const profile: UserProfile = {
      personal_information: profileData,
      career_preferences: preferencesData,
    };
    try {
      const savedProfile = await saveUserProfile(token, profile);
      setProfileData(savedProfile.personal_information);
      setPreferencesData(savedProfile.career_preferences);
      setIsEditingProfile(false);
      setIsEditingPreferences(false);
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : "Unable to save your profile.");
    } finally {
      setProfileSaving(false);
    }
  }

  const handleFileUpload = async (file: File) => {
    if (!file) return;
    setResumeFile(file.name);
    setResumeStatus("uploading");
    setResumeError("");

    if (file.size > 5 * 1024 * 1024) {
      setResumeError("Resume files must be 5 MB or smaller.");
      setResumeStatus("error");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      setResumeStatus("parsing");
      const response = await fetch(`${API_BASE_URL}/api/parse-resume`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorResponse = await response.json().catch(() => null) as { detail?: unknown } | null;
        throw new Error(
          typeof errorResponse?.detail === "string"
            ? errorResponse.detail
            : `Resume parsing failed (${response.status})`,
        );
      }
      
      const data = await response.json();

      setResumeStatus("done");
      const parsedSkills = Array.isArray(data.skills)
        ? data.skills.filter((skill: unknown): skill is string => typeof skill === "string")
        : [];
      setExtractedSkills(parsedSkills);
      setManualSkills(parsedSkills);
    } catch (error) {
      setResumeError(error instanceof Error ? error.message : "Unable to parse this resume.");
      setResumeStatus("error");
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  };

  const removeExtracted = (skill: string) => {
    setExtractedSkills((prev) => prev.filter((item) => item !== skill));
    setManualSkills((prev) => prev.filter((item) => item !== skill));
  };

  const addExtracted = () => {
    const trimmed = newSkill.trim();
    if (trimmed && !extractedSkills.includes(trimmed)) {
      setExtractedSkills((prev) => [...prev, trimmed]);
      setManualSkills((prev) => prev.includes(trimmed) ? prev : [...prev, trimmed]);
      setNewSkill("");
    }
  };

  const removeManual = (skill: string) => {
    setManualSkills((prev) => prev.filter((item) => item !== skill));
    setExtractedSkills((prev) => prev.filter((item) => item !== skill));
  };

  const statusConfig: Record<ResumeStatus, { label: string; color: string; icon: JSX.Element }> = {
    idle: { label: "", color: "", icon: <></> },
    uploading: { label: "Uploading...", color: "text-primary", icon: <Upload size={13} className="animate-bounce" /> },
    parsing: { label: "Parsing resume with NLP...", color: "text-accent", icon: <RefreshCcw size={13} className="animate-spin" /> },
    done: { label: "Parse complete — review and edit extracted skills below", color: "text-emerald-700", icon: <CheckCircle2 size={13} /> },
    error: { label: "Parse failed — please try again", color: "text-red-500", icon: <AlertCircle size={13} /> },
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-foreground">My Profile</h2>
      </div>
      {profileError && (
        <p role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-600">
          {profileError}
        </p>
      )}
      {!profileLoaded && !profileError && (
        <p role="status" className="text-xs text-muted-foreground">Loading your saved profile…</p>
      )}

      {/* Identity */}
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-foreground">Personal Information</h3>
          <button 
            onClick={() => isEditingProfile ? void persistProfile() : setIsEditingProfile(true)}
            disabled={!profileLoaded || profileSaving}
            className="text-xs font-semibold text-primary hover:text-primary/80 transition-colors"
          >
            {isEditingProfile ? (profileSaving ? "Saving…" : "Save") : "Edit"}
          </button>
        </div>
        
        <div className="flex items-start gap-5">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary font-bold text-xl flex-shrink-0">
            {profileData.name.split(" ").map(n => n[0]).join("")}
          </div>
          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              {isEditingProfile ? (
                <input 
                  className="bg-muted border border-border rounded text-sm font-bold text-foreground px-2 py-1 mb-2 w-full"
                  value={profileData.name}
                  onChange={e => setProfileData({...profileData, name: e.target.value})}
                />
              ) : (
                <h3 className="text-base font-bold text-foreground">{profileData.name}</h3>
              )}
              
              <div className="space-y-1.5 mt-2">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Mail size={11} />
                  {isEditingProfile ? (
                    <input className="bg-muted border border-border rounded px-1 w-full" value={profileData.email} onChange={e => setProfileData({...profileData, email: e.target.value})} />
                  ) : (
                    <span>{profileData.email}</span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Phone size={11} />
                  {isEditingProfile ? (
                    <input className="bg-muted border border-border rounded px-1 w-full" value={profileData.phone} onChange={e => setProfileData({...profileData, phone: e.target.value})} />
                  ) : (
                    <span>{profileData.phone}</span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <MapPin size={11} />
                  {isEditingProfile ? (
                    <input className="bg-muted border border-border rounded px-1 w-full" value={profileData.location} onChange={e => setProfileData({...profileData, location: e.target.value})} />
                  ) : (
                    <span>{profileData.location}</span>
                  )}
                </div>
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1.5">
                <GraduationCap size={11} />
                {isEditingProfile ? (
                  <input className="bg-muted border border-border rounded px-1 w-full font-medium text-foreground" value={profileData.degree} onChange={e => setProfileData({...profileData, degree: e.target.value})} />
                ) : (
                  <span className="font-medium text-foreground">{profileData.degree}</span>
                )}
              </div>
              {isEditingProfile ? (
                <div className="flex gap-2 ml-4 mb-2">
                  <input className="bg-muted border border-border rounded px-1 text-xs text-muted-foreground w-full" value={profileData.university} onChange={e => setProfileData({...profileData, university: e.target.value})} />
                  <input className="bg-muted border border-border rounded px-1 text-xs text-muted-foreground w-full" value={profileData.gradDate} onChange={e => setProfileData({...profileData, gradDate: e.target.value})} />
                </div>
              ) : (
                <p className="text-xs text-muted-foreground ml-4">{profileData.university} · {profileData.gradDate}</p>
              )}
              
              <div className="flex items-center gap-2 text-xs text-muted-foreground mt-2 mb-1.5">
                <Building2 size={11} />
                {isEditingProfile ? (
                  <input className="bg-muted border border-border rounded px-1 w-full font-medium text-foreground" value={profileData.internshipCompany} onChange={e => setProfileData({...profileData, internshipCompany: e.target.value})} />
                ) : (
                  <span className="font-medium text-foreground">Internship — {profileData.internshipCompany}</span>
                )}
              </div>
              {isEditingProfile ? (
                <div className="flex gap-2 ml-4">
                  <input className="bg-muted border border-border rounded px-1 text-xs text-muted-foreground w-full" value={profileData.internshipRole} onChange={e => setProfileData({...profileData, internshipRole: e.target.value})} />
                  <input className="bg-muted border border-border rounded px-1 text-xs text-muted-foreground w-full" value={profileData.internshipDuration} onChange={e => setProfileData({...profileData, internshipDuration: e.target.value})} />
                </div>
              ) : (
                <p className="text-xs text-muted-foreground ml-4">{profileData.internshipRole} · {profileData.internshipDuration}</p>
              )}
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
              <p className="text-xs text-muted-foreground mt-1">PDF, DOCX, or TXT up to 5MB · or <span className="text-primary underline">browse files</span></p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt"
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
              {(resumeStatus === "done" || resumeStatus === "error") && (
                <button
                  onClick={() => {
                    setResumeStatus("idle"); setResumeFile(null); setResumeError("");
                  }}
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

        {resumeStatus === "error" && resumeError && (
          <p role="alert" className="mt-3 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-400">
            {resumeError}
          </p>
        )}

        {/* Extracted skills */}
        {resumeStatus === "done" && (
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
              {extractedSkills.length > 0 ? extractedSkills.map((s) => (
                <span
                  key={s}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-800 group/chip"
                >
                  {s}
                  <button
                    onClick={() => removeExtracted(s)}
                    className="text-emerald-700 transition-colors hover:text-emerald-900"
                  >
                    <X size={10} />
                  </button>
                </span>
              )) : (
                <p className="text-xs text-muted-foreground">No supported skills were found in this resume.</p>
              )}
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
                className="flex items-center gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold px-3 py-2 rounded-lg transition-colors"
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
          {manualSkills.length > 0 ? manualSkills.map((s) => (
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
          )) : (
            <p className="text-xs text-muted-foreground">
              {resumeStatus === "done"
                ? "No supported skills were found in this resume."
                : resumeStatus === "error"
                  ? "Resume parsing failed. Try uploading another PDF or DOCX."
                  : resumeStatus === "uploading" || resumeStatus === "parsing"
                    ? "Resume is being processed..."
                    : "No resume uploaded. Upload a PDF or DOCX to extract skills."}
            </p>
          )}
        </div>
      </div>

      {/* Career target */}
      <div className="bg-card border border-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-foreground">Career Preferences</h3>
          <button 
            onClick={() => isEditingPreferences ? void persistProfile() : setIsEditingPreferences(true)}
            disabled={!profileLoaded || profileSaving}
            className="text-xs font-semibold text-primary hover:text-primary/80 transition-colors"
          >
            {isEditingPreferences ? (profileSaving ? "Saving…" : "Save") : "Edit"}
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            { key: "targetRole", label: "Target Role", options: ["Data Scientist", "Data Analyst", "ML Engineer", "Software Engineer"] },
            { key: "industry", label: "Preferred Industry", options: ["Technology / Fintech", "Healthcare", "Finance", "E-commerce", "Consulting"] },
            { key: "location", label: "Location", options: ["Kuala Lumpur, MY", "Singapore", "Remote", "Jakarta, ID"] },
            { key: "expectedSalary", label: "Expected Salary" },
            { key: "workArrangement", label: "Work Arrangement", options: ["Remote", "Hybrid", "On-site"] },
            { key: "openTo", label: "Open To", options: ["Full-time", "Contract", "Full-time · Contract"] },
          ].map((f) => (
            <div key={f.key} className="bg-muted/60 rounded-lg px-3 py-2.5 flex flex-col justify-center min-h-[52px]">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">{f.label}</p>
              {isEditingPreferences ? (
                f.options ? (
                  <select 
                    className="bg-background border border-border rounded px-1 py-0.5 text-xs font-semibold text-foreground w-full"
                    value={preferencesData[f.key as keyof typeof preferencesData]}
                    onChange={e => setPreferencesData({...preferencesData, [f.key]: e.target.value})}
                  >
                    {f.options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                ) : (
                  <input 
                    className="bg-background border border-border rounded px-1 py-0.5 text-xs font-semibold text-foreground w-full"
                    value={preferencesData[f.key as keyof typeof preferencesData]}
                    onChange={e => setPreferencesData({...preferencesData, [f.key]: e.target.value})}
                  />
                )
              ) : (
                <p className="text-xs font-semibold text-foreground">{preferencesData[f.key as keyof typeof preferencesData]}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}


// ─── Root App ─────────────────────────────────────────────────────────────────

export default function App() {
  const [authToken, setAuthToken] = useState(() => window.localStorage.getItem("careeriq.authToken"));
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState("");
  const [activeNav, setActiveNav] = useState("dashboard");
  const [recommendationSummary, setRecommendationSummary] = useState<{
    employabilityScore: number;
    listingCount: number;
  } | null>(null);

  useEffect(() => {
    if (!authToken) {
      setAuthReady(true);
      setCurrentUser(null);
      return;
    }

    let cancelled = false;
    setAuthReady(false);
    getCurrentUser(authToken)
      .then((user) => {
        if (!cancelled) {
          setCurrentUser(user);
          setAuthError("");
        }
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setCurrentUser(null);
        setAuthError(error instanceof Error ? error.message : "Unable to restore your session.");
        if (error instanceof AuthApiError && error.status === 401) {
          window.localStorage.removeItem("careeriq.authToken");
          setAuthToken(null);
        }
      })
      .finally(() => {
        if (!cancelled) setAuthReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, [authToken]);

  function handleLogin(user: AuthUser, token: string) {
    window.localStorage.setItem("careeriq.authToken", token);
    setAuthToken(token);
    setCurrentUser(user);
    setAuthError("");
    setAuthReady(true);
  }

  async function handleLogout() {
    if (!authToken) return;
    try {
      await logout(authToken);
      window.localStorage.removeItem("careeriq.authToken");
      setAuthToken(null);
      setCurrentUser(null);
      setAuthError("");
    } catch (error) {
      if (error instanceof AuthApiError && error.status === 401) {
        window.localStorage.removeItem("careeriq.authToken");
        setAuthToken(null);
        setCurrentUser(null);
        setAuthError("");
      } else {
        setAuthError(error instanceof Error ? error.message : "Unable to log out.");
      }
    }
  }

  if (!authReady || !currentUser) {
    if (!authReady) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center" role="status">
          <span className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          <span className="sr-only">Checking your session</span>
        </div>
      );
    }
    return <LoginView onLogin={handleLogin} initialError={authError} />;
  }

  const views: Record<string, JSX.Element> = {
    dashboard: <DashboardView onRecommendationSummary={setRecommendationSummary} />,
    jobs: <JobsView />,
    skills: <SkillsView />,
    profile: <ProfileView user={currentUser} token={authToken ?? ""} />,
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
              <Zap size={14} className="text-sidebar-primary-foreground" />
            </div>
            <div>
              <p className="text-sm font-bold text-sidebar-foreground leading-none">CareerIQ</p>
              <p className="text-[9px] text-sidebar-foreground/70 mt-0.5 tracking-wider">ANALYTICS PLATFORM</p>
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
                    : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent"
                }`}
              >
                <Icon size={15} />
                {item.label}
                {item.id === "jobs" && (
                  <span
                    className="ml-auto text-[9px] font-bold bg-sidebar-primary text-sidebar-primary-foreground px-1.5 py-0.5 rounded-sm"
                    style={{ fontFamily: "'DM Mono', monospace" }}
                  >
                    {recommendationSummary?.listingCount ?? "--"}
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
              <span className="text-[10px] font-semibold text-sidebar-foreground/70 uppercase tracking-widest">Employability</span>
              <span className="text-[10px] text-emerald-700 font-semibold">Market</span>
            </div>
            <div className="text-3xl font-bold text-sidebar-primary" style={{ fontFamily: "'DM Mono', monospace" }}>
              {recommendationSummary ? `${Math.round(recommendationSummary.employabilityScore)}%` : "--"}
            </div>
            <div className="h-1 bg-sidebar-border rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-sidebar-primary rounded-full" style={{ width: `${recommendationSummary?.employabilityScore ?? 0}%` }} />
            </div>
            <p className="text-[10px] text-sidebar-foreground/70 mt-1.5">Average top 5 job matches</p>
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
                Welcome back, {currentUser.full_name.split(" ")[0]}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveNav("profile")}
              aria-label={`Go to profile for ${currentUser.full_name}`}
              title={currentUser.email}
              className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs transition-colors hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {currentUser.full_name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Log out"
              title="Log out"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <LogOut size={16} />
            </button>
          </div>
        </header>
        {authError && (
          <p role="alert" className="border-b border-red-500/20 bg-red-500/10 px-6 py-2 text-xs text-red-600">
            {authError}
          </p>
        )}

        {/* Content */}
        <main className="flex-1 overflow-y-auto px-6 py-6">
          {views[activeNav]}
        </main>
      </div>
    </div>
  );
}
