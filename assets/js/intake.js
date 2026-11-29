const ARTELLIGENCE_INTAKE = {
  mode: "supabase",
  email: "ahmedissam.work@gmail.com",
  supabaseUrl: "https://owlglaqltdniywcprzab.supabase.co",
  supabaseAnonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im93bGdsYXFsdGRuaXl3Y3ByemFiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUzNTY2NDgsImV4cCI6MjExMDkzMjY0OH0._Y7iR4YU7z10-TOkRHSYC_466_5pJ3mFSYjRqGgbWGo",
  notifyUrl: "https://owlglaqltdniywcprzab.supabase.co/functions/v1/notify-lead",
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

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    if (statusEl) statusEl.textContent = "جاري إرسال البريف...";

    const fd = new FormData(form);
    const company = (fd.get("company") || "New Client").toString().trim();
    const fullName = (fd.get("full_name") || "").toString().trim();
    const email = (fd.get("email") || "").toString().trim();
    const phone = (fd.get("phone") || "").toString().trim();
    const goalsArr = fd.getAll("goals").map(String);

    const briefRecord = {
      full_name: fullName,
      company: company,
      role: (fd.get("role") || "").toString().trim() || null,
      email: email,
      phone: phone || null,
      country: (fd.get("country") || "").toString().trim() || null,
      sector: (fd.get("sector") || "").toString().trim() || null,
      company_size: (fd.get("company_size") || "").toString().trim() || null,
      ai_maturity: (fd.get("ai_maturity") || "").toString().trim() || null,
      goals: goalsArr,
      budget: (fd.get("budget") || "").toString().trim() || null,
      timeline: (fd.get("timeline") || "").toString().trim() || null,
      notes: (fd.get("notes") || "").toString().trim(),
      source_url: window.location.href,
    };

    try {
      const res = await fetch(`${ARTELLIGENCE_INTAKE.supabaseUrl}/rest/v1/artelligence_client_briefs`, {
        method: "POST",
        headers: {
          apikey: ARTELLIGENCE_INTAKE.supabaseAnonKey,
          Authorization: `Bearer ${ARTELLIGENCE_INTAKE.supabaseAnonKey}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify(briefRecord),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const tgPayload = {
        kind: "brief",
        payload: {
          sender_name: `${fullName} (${company})`,
          sender_contact: `${email}${phone ? " | " + phone : ""}`,
          message: [
            "بريف استراتيجي جديد (Artelligence)",
            `القطاع: ${briefRecord.sector || "-"}`,
            `النضج: ${briefRecord.ai_maturity || "-"}`,
            `الميزانية: ${briefRecord.budget || "-"}`,
            `الجدول: ${briefRecord.timeline || "-"}`,
            `الأهداف: ${goalsArr.join(", ") || "-"}`,
            `الملاحظات: ${briefRecord.notes}`,
            "لوحة الإدارة: https://ahmedissamramadan.github.io/artelligence-brief/dashboard.html",
          ].join("\n"),
        },
      };

      fetch(ARTELLIGENCE_INTAKE.notifyUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(tgPayload),
      }).catch(() => {});

      try { localStorage.removeItem(DRAFT_KEY); } catch (_) {}
      form.reset();
      if (statusEl) {
        statusEl.innerHTML =
          'تم استلام البريف وحفظه بنجاح. سيتواصل معك أحمد عصام قريباً. ' +
          '<a href="https://wa.me/201008547934" target="_blank" style="color:#FFFFFF;text-decoration:underline;margin-right:8px;">تواصل مباشر عبر واتساب (01008547934)</a>';
      }
    } catch (_) {
      const lines = [
        `الاسم: ${fullName}`,
        `الشركة: ${company}`,
        `البريد: ${email}`,
        `الهاتف: ${phone || "-"}`,
        `القطاع: ${briefRecord.sector || "-"}`,
        `النضج: ${briefRecord.ai_maturity || "-"}`,
        `الأهداف: ${goalsArr.join(", ") || "-"}`,
        `الميزانية: ${briefRecord.budget || "-"}`,
        `الملاحظات: ${briefRecord.notes}`,
      ];
      const subject = encodeURIComponent(`Artelligence Brief | ${company}`);
      const body = encodeURIComponent(lines.join("\n"));
      window.location.href = `mailto:${ARTELLIGENCE_INTAKE.email}?subject=${subject}&body=${body}`;
      if (statusEl) {
        statusEl.textContent = "تعذر الحفظ السحابي لحظياً، تم فتح برنامج البريد لإرسال البريف إلى ahmedissam.work@gmail.com.";
      }
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
})();
