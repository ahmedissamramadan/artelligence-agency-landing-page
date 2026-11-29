const SUPABASE_URL = "https://owlglaqltdniywcprzab.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im93bGdsYXFsdGRuaXl3Y3ByemFiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUzNTY2NDgsImV4cCI6MjExMDkzMjY0OH0._Y7iR4YU7z10-TOkRHSYC_466_5pJ3mFSYjRqGgbWGo";

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const authView = document.getElementById("auth-view");
const dashView = document.getElementById("dashboard-view");
const authStatus = document.getElementById("auth-status");
const loginForm = document.getElementById("login-form");
const magicBtn = document.getElementById("magic-link-btn");
const logoutBtn = document.getElementById("logout-btn");
const briefsList = document.getElementById("briefs-list");
const searchInput = document.getElementById("search-input");
const statusFilter = document.getElementById("status-filter");
const teamPanel = document.getElementById("team-panel");
const teamList = document.getElementById("team-list");
const addTeamForm = document.getElementById("add-team-form");

let allBriefs = [];
let currentRole = null;

async function checkAccess(user) {
  if (!user || !user.email) return null;
  const { data, error } = await sb
    .from("artelligence_team_access")
    .select("email, role")
    .ilike("email", user.email)
    .maybeSingle();
  if (error || !data) return null;
  return data.role;
}

async function loadBriefs() {
  const { data, error } = await sb
    .from("artelligence_client_briefs")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) return;
  allBriefs = data || [];
  renderBriefs();
}

function renderBriefs() {
  const q = (searchInput.value || "").toLowerCase();
  const st = statusFilter.value;

  document.getElementById("kpi-total").textContent = allBriefs.length;
  document.getElementById("kpi-new").textContent = allBriefs.filter((b) => b.status === "new").length;
  document.getElementById("kpi-reviewing").textContent = allBriefs.filter((b) => b.status === "reviewing").length;
  document.getElementById("kpi-qualified").textContent = allBriefs.filter((b) => b.status === "qualified").length;

  const filtered = allBriefs.filter((b) => {
    const matchStatus = st === "all" || b.status === st;
    const text = `${b.full_name} ${b.company} ${b.email}`.toLowerCase();
    return matchStatus && text.includes(q);
  });

  if (!filtered.length) {
    briefsList.innerHTML = '<div class="card"><p>لا توجد بريفات مطابقة حالياً.</p></div>';
    return;
  }

  briefsList.innerHTML = filtered
    .map(
      (b) => `
    <div class="card">
      <div class="nav-wrap">
        <span class="label-mono">${b.status.toUpperCase()}</span>
        <span class="label-mono">${new Date(b.created_at).toLocaleDateString("ar-EG")}</span>
      </div>
      <h3>${b.company} - ${b.full_name}</h3>
      <p>${b.email} ${b.phone ? " | " + b.phone : ""}</p>
      <p>القطاع: ${b.sector || "-"} | الميزانية: ${b.budget || "-"} | الجدول: ${b.timeline || "-"}</p>
      <p>المستوى: ${b.ai_maturity || "-"}</p>
      <p>الأهداف: ${(b.goals || []).join(", ") || "-"}</p>
      <p>${b.notes}</p>
      <div class="form-group" style="margin-top: 8px;">
        <label>تحديث الحالة</label>
        <select class="form-control" onchange="window.updateBriefStatus('${b.id}', this.value)">
          ${["new", "reviewing", "contacted", "qualified", "archived"]
            .map((s) => `<option value="${s}" ${b.status === s ? "selected" : ""}>${s}</option>`)
            .join("")}
        </select>
      </div>
      <div class="form-group" style="margin-bottom: 0;">
        <label>ملاحظات داخلية</label>
        <textarea class="form-control" rows="2" onblur="window.updateBriefNotes('${b.id}', this.value)">${b.internal_notes || ""}</textarea>
      </div>
    </div>`
    )
    .join("");
}

window.updateBriefStatus = async function (id, status) {
  await sb.from("artelligence_client_briefs").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
  loadBriefs();
};

window.updateBriefNotes = async function (id, internal_notes) {
  await sb.from("artelligence_client_briefs").update({ internal_notes, updated_at: new Date().toISOString() }).eq("id", id);
};

async function loadTeam() {
  if (currentRole !== "owner") return;
  teamPanel.style.display = "block";
  const { data } = await sb.from("artelligence_team_access").select("*").order("created_at", { ascending: true });
  teamList.innerHTML = (data || [])
    .map(
      (m) => `
    <div class="nav-wrap" style="padding: 8px 0; border-bottom: 1px solid var(--art-border-dark);">
      <span>${m.email} (${m.role})</span>
      ${m.role !== "owner" ? `<button class="btn-outline" onclick="window.removeTeamMember('${m.email}')">حذف</button>` : ""}
    </div>`
    )
    .join("");
}

window.removeTeamMember = async function (email) {
  await sb.from("artelligence_team_access").delete().eq("email", email);
  loadTeam();
};

if (addTeamForm) {
  addTeamForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("team-email").value.trim().toLowerCase();
    const role = document.getElementById("team-role").value;
    await sb.from("artelligence_team_access").upsert({ email, role });
    addTeamForm.reset();
    loadTeam();
  });
}

async function initSession() {
  const { data } = await sb.auth.getSession();
  const user = data?.session?.user;
  if (!user) {
    authView.style.display = "block";
    dashView.style.display = "none";
    return;
  }
  const role = await checkAccess(user);
  if (!role) {
    await sb.auth.signOut();
    authView.style.display = "block";
    dashView.style.display = "none";
    authStatus.textContent = "هذا الحساب غير مصرح له بالوصول إلى لوحة Artelligence.";
    return;
  }
  currentRole = role;
  authView.style.display = "none";
  dashView.style.display = "block";
  loadBriefs();
  loadTeam();

  sb.channel("artelligence-briefs-live")
    .on("postgres_changes", { event: "*", schema: "public", table: "artelligence_client_briefs" }, () => {
      loadBriefs();
    })
    .subscribe();
}

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;
  authStatus.textContent = "جاري التحقق...";
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) {
    authStatus.textContent = error.message;
  } else {
    initSession();
  }
});

magicBtn.addEventListener("click", async () => {
  const email = document.getElementById("login-email").value.trim();
  if (!email) {
    authStatus.textContent = "أدخل البريد الإلكتروني أولاً.";
    return;
  }
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.href },
  });
  authStatus.textContent = error ? error.message : "تم إرسال رابط الدخول السريع إلى بريدك الإلكتروني.";
});

logoutBtn.addEventListener("click", async () => {
  await sb.auth.signOut();
  initSession();
});

searchInput.addEventListener("input", renderBriefs);
statusFilter.addEventListener("change", renderBriefs);

initSession();
