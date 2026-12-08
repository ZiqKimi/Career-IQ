import re

with open("src/app/App.tsx", "r") as f:
    content = f.read()

# Define the new ProfileView
new_profile_view = """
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
  
  // Edit Profile States
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileData, setProfileData] = useState({
    name: "Ahmad Zulkifli",
    email: "ahmad.zulkifli@graduate.um.edu.my",
    phone: "+60 12-345 6789",
    location: "Kuala Lumpur, Malaysia",
    degree: "Bachelor of Computer Science (Data Science)",
    university: "Universiti Malaya",
    gradDate: "Expected Dec 2025",
    internshipRole: "Data Analytics Intern",
    internshipCompany: "Tenaga Nasional Berhad",
    internshipDuration: "Jun – Aug 2024"
  });

  // Edit Preferences States
  const [isEditingPreferences, setIsEditingPreferences] = useState(false);
  const [preferencesData, setPreferencesData] = useState({
    targetRole: "Data Scientist",
    industry: "Technology / Fintech",
    location: "Kuala Lumpur, MY",
    expectedSalary: "MYR 5,000 – 7,000",
    workArrangement: "Hybrid",
    openTo: "Full-time · Contract"
  });

  const handleFileUpload = async (file: File) => {
    if (!file) return;
    setResumeFile(file.name);
    setResumeStatus("uploading");

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("http://localhost:8000/api/parse-resume", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Parse failed");
      }
      
      setResumeStatus("parsing");
      const data = await response.json();
      
      setResumeStatus("done");
      if (data.skills && data.skills.length > 0) {
        setExtractedSkills(data.skills);
        // Also add them to manual skills if they aren't there
        const newSkills = data.skills.filter((s: string) => !manualSkills.includes(s));
        setManualSkills(prev => [...prev, ...newSkills]);
      } else {
        setExtractedSkills(INITIAL_EXTRACTED_SKILLS);
      }
    } catch (error) {
      console.error(error);
      setResumeStatus("error");
    }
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
      if (!manualSkills.includes(trimmed)) {
        setManualSkills((prev) => [...prev, trimmed]);
      }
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
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-foreground">My Profile</h2>
      </div>

      {/* Identity */}
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-foreground">Personal Information</h3>
          <button 
            onClick={() => setIsEditingProfile(!isEditingProfile)}
            className="text-xs font-semibold text-primary hover:text-primary/80 transition-colors"
          >
            {isEditingProfile ? "Save" : "Edit"}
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
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-foreground">Career Preferences</h3>
          <button 
            onClick={() => setIsEditingPreferences(!isEditingPreferences)}
            className="text-xs font-semibold text-primary hover:text-primary/80 transition-colors"
          >
            {isEditingPreferences ? "Save" : "Edit"}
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
"""

# Extract the old ProfileView and replace it
# We need to find `type ResumeStatus = ...` and the end of `ProfileView` function.
pattern = re.compile(r'type ResumeStatus = "idle".*?^}\n', re.DOTALL | re.MULTILINE)
new_content = pattern.sub(new_profile_view + "\n", content)

with open("src/app/App.tsx", "w") as f:
    f.write(new_content)

print("Replaced ProfileView successfully.")
