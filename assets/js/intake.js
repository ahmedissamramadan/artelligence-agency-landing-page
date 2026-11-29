const ARTELLIGENCE_INTAKE = {
  mode: "mailto",
  email: "ahmedissam.work@gmail.com",
  supabaseUrl: null,
  supabaseAnonKey: null,
};

(function () {
  const DRAFT_KEY = "artelligence_brief_draft";
  const form = document.getElementById("artelligence-brief-form");
  const statusEl = document.getElementById("brief-status");
  if (!form) return;

  function loadDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      Object.keys(data).forEach((key) => {
        const els = form.querySelectorAll(`[name="${key}"]`);
        els.forEach((el) => {
          if (el.type === "checkbox" || el.type === "radio") {
            const vals = Array.isArray(data[key]) ? data[key] : [data[key]];
            el.checked = vals.includes(el.value);
          } else {
            el.value = data[key];
          }
        });
      });
    } catch (_) {}
  }

  function saveDraft() {
    const fd = new FormData(form);
    const obj = {};
    for (const [k, v] of fd.entries()) {
      if (k === "goals") {
        obj[k] = obj[k] || [];
        obj[k].push(v);
      } else {
        obj[k] = v;
      }
    }
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(obj));
    } catch (_) {}
  }

  loadDraft();
  form.addEventListener("input", saveDraft);
  form.addEventListener("change", saveDraft);

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    const fd = new FormData(form);
    const company = fd.get("company") || "New Client";
    const goals = fd.getAll("goals").join(", ") || "-";

    const lines = [
      `الاسم: ${fd.get("full_name") || "-"}`,
      `الشركة: ${company}`,
      `المسمى الوظيفي: ${fd.get("role") || "-"}`,
      `البريد: ${fd.get("email") || "-"}`,
      `الهاتف: ${fd.get("phone") || "-"}`,
      `الدولة: ${fd.get("country") || "-"}`,
      `القطاع: ${fd.get("sector") || "-"}`,
      `حجم الشركة: ${fd.get("company_size") || "-"}`,
      `مستوى النضج: ${fd.get("ai_maturity") || "-"}`,
      `الأهداف: ${goals}`,
      `الميزانية: ${fd.get("budget") || "-"}`,
      `الجدول الزمني: ${fd.get("timeline") || "-"}`,
      `التحدي والملاحظات: ${fd.get("notes") || "-"}`,
    ];

    if (ARTELLIGENCE_INTAKE.mode === "mailto") {
      const subject = encodeURIComponent(`Artelligence Brief | ${company}`);
      const body = encodeURIComponent(lines.join("\n"));
      window.location.href = `mailto:${ARTELLIGENCE_INTAKE.email}?subject=${subject}&body=${body}`;
      try { localStorage.removeItem(DRAFT_KEY); } catch (_) {}
      if (statusEl) {
        statusEl.textContent = "تم تجهيز البريف بنجاح وفتح برنامج البريد لإرساله إلى ahmedissam.work@gmail.com.";
      }
    } else if (ARTELLIGENCE_INTAKE.mode === "supabase") {
      // TODO supabase: insert into artelligence_client_briefs
    }
  });
})();
