const requiredFields = ["name", "email", "phone", "leadZip"];

export default async function handler(request, response) {
  if (request.method === "GET") {
    return response.status(200).json({
      ok: true,
      supabaseConfigured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY),
      emailConfigured: Boolean(process.env.RESEND_API_KEY && process.env.LEAD_NOTIFY_TO && process.env.LEAD_NOTIFY_FROM),
    });
  }

  if (request.method !== "POST") {
    response.setHeader("Allow", "GET, POST");
    return response.status(405).json({ error: "Method not allowed" });
  }

  const lead = request.body;

  if (lead?.company) {
    return response.status(200).json({
      ok: true,
    });
  }

  const missing = requiredFields.filter((field) => !lead?.[field]);

  if (missing.length > 0) {
    return response.status(400).json({
      error: "Missing required fields",
      fields: missing,
    });
  }

  const validationError = validateLead(lead);

  if (validationError) {
    return response.status(400).json({
      error: validationError,
    });
  }

  const record = normalizeLead(lead);

  try {
    await saveToSupabase(record);
    await sendLeadEmail(record);

    return response.status(201).json({
      ok: true,
    });
  } catch (error) {
    console.error(error);

    return response.status(500).json({
      error: "Unable to save lead",
    });
  }
}

function validateLead(lead) {
  const email = String(lead.email || "").trim();
  const phone = String(lead.phone || "").trim();
  const zip = String(lead.leadZip || "").trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "Invalid email";
  }

  if (!/^\d{5}$/.test(zip)) {
    return "Invalid ZIP code";
  }

  if (phone.replace(/\D/g, "").length < 10) {
    return "Invalid phone number";
  }

  return "";
}

function normalizeLead(lead) {
  return {
    name: String(lead.name || "").trim(),
    email: String(lead.email || "").trim().toLowerCase(),
    phone: String(lead.phone || "").trim(),
    zip_code: String(lead.leadZip || "").trim(),
    city: String(lead.city || "").trim(),
    state: String(lead.state || "").trim(),
    timeline: String(lead.timeline || "").trim(),
    ownership: String(lead.ownership || "").trim(),
    parking_type: String(lead.parkingType || "").trim(),
    panel_location: String(lead.panelLocation || "").trim(),
    has_charger: String(lead.hasCharger || "").trim(),
    preferred_contact: String(lead.preferredContact || "").trim(),
    notes: String(lead.notes || "").trim(),
    estimate: String(lead.estimate || "").trim(),
    calculator: lead.calculator || {},
    source_path: String(lead.sourcePath || "/").trim(),
  };
}

async function saveToSupabase(record) {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Supabase environment variables are not configured");
  }

  const response = await fetch(`${supabaseUrl}/rest/v1/leads`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      Prefer: "return=minimal",
    },
    body: JSON.stringify(record),
  });

  if (!response.ok) {
    throw new Error(`Supabase insert failed: ${response.status}`);
  }
}

async function sendLeadEmail(record) {
  const resendApiKey = process.env.RESEND_API_KEY;
  const leadNotifyTo = process.env.LEAD_NOTIFY_TO;
  const leadNotifyFrom = process.env.LEAD_NOTIFY_FROM;

  if (!resendApiKey || !leadNotifyTo || !leadNotifyFrom) {
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${resendApiKey}`,
    },
    body: JSON.stringify({
      from: leadNotifyFrom,
      to: leadNotifyTo,
      subject: `New EV charger lead in ${record.zip_code}`,
      html: buildEmailHtml(record),
    }),
  });

  if (!response.ok) {
    throw new Error(`Resend email failed: ${response.status}`);
  }
}

function buildEmailHtml(record) {
  return `
    <h1>New ChargeQuote lead</h1>
    <p><strong>Name:</strong> ${escapeHtml(record.name)}</p>
    <p><strong>Email:</strong> ${escapeHtml(record.email)}</p>
    <p><strong>Phone:</strong> ${escapeHtml(record.phone)}</p>
    <p><strong>ZIP:</strong> ${escapeHtml(record.zip_code)}</p>
    <p><strong>City/State:</strong> ${escapeHtml([record.city, record.state].filter(Boolean).join(", ") || "Not provided")}</p>
    <p><strong>Timeline:</strong> ${escapeHtml(record.timeline)}</p>
    <p><strong>Parking:</strong> ${escapeHtml(record.parking_type || "Not provided")}</p>
    <p><strong>Panel location:</strong> ${escapeHtml(record.panel_location || "Not provided")}</p>
    <p><strong>Has charger:</strong> ${escapeHtml(record.has_charger || "Not provided")}</p>
    <p><strong>Preferred contact:</strong> ${escapeHtml(record.preferred_contact || "Not provided")}</p>
    <p><strong>Estimate:</strong> ${escapeHtml(record.estimate)}</p>
    <p><strong>Notes:</strong> ${escapeHtml(record.notes || "None")}</p>
  `;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
