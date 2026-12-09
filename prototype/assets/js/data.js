/* =========================================================
   CMMS — mock data + module registry
   Replace these objects with API responses when wiring a backend.
   ========================================================= */
(function () {
  "use strict";
  const CMMS = (window.CMMS = window.CMMS || {});

  const img = (id, w, h) =>
    `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w || 640}${h ? `&h=${h}` : ""}&q=80`;

  /* ---------- Module registry (drives nav, routes, search) ---------- */
  const modules = [
    {
      id: "dashboard",
      label: "Dashboard",
      group: "Overview",
      icon: "layout-dashboard",
      description: "Live plant health, maintenance KPIs and today's priorities.",
      image: img("photo-1586528116311-ad8dd3c8310d", 900, 600),
      planned: []
    },
    {
      id: "calendar",
      label: "Calendar",
      group: "Overview",
      icon: "calendar-days",
      description: "One schedule for preventive work, corrective jobs, permits and shutdowns.",
      image: img("photo-1587293852726-70cdb56c2866", 900, 600),
      planned: [
        { title: "Maintenance calendar", desc: "Month, week and agenda views of every scheduled job." },
        { title: "Drag-and-drop rescheduling", desc: "Move work orders and PM tasks across days with conflict warnings." },
        { title: "Crew availability", desc: "See technician shifts, leave and on-call coverage beside the work." },
        { title: "Permit overlay", desc: "Plot PTW validity windows against the jobs that depend on them." }
      ]
    },
    {
      id: "preventive-maintenance",
      label: "Preventive Maintenance",
      group: "Maintenance",
      icon: "repeat",
      description: "Plans, frequencies and checklists that keep assets ahead of failure.",
      image: img("photo-1581092160562-40aa08e78837", 900, 600),
      planned: [
        { title: "PM plans & triggers", desc: "Time-based, meter-based and condition-based schedules." },
        { title: "Digital checklists", desc: "Step-by-step task templates with readings and photo capture." },
        { title: "Compliance tracking", desc: "On-time completion, skipped tasks and overdue escalation." },
        { title: "Auto-generated work orders", desc: "Spawn jobs ahead of due dates with the right crew and parts." }
      ]
    },
    {
      id: "work-request",
      label: "Work Request",
      group: "Maintenance",
      icon: "inbox",
      description: "A simple intake for anyone on site to report a fault or request work.",
      image: img("photo-1621905252507-b35492cc74b4", 900, 600),
      planned: [
        { title: "Request intake", desc: "QR-code and mobile form with photo and priority guidance." },
        { title: "Triage board", desc: "Review, reject, duplicate or approve incoming requests." },
        { title: "Convert to work order", desc: "One-click conversion with requester and asset carried over." },
        { title: "SLA timers", desc: "Response and resolution targets by priority and area." }
      ]
    },
    {
      id: "work-order",
      label: "Work Order",
      group: "Maintenance",
      icon: "clipboard-list",
      badge: "24",
      description: "Plan, assign, execute and sign off every maintenance job.",
      image: img("photo-1621905251189-08b45d6a269e", 900, 600),
      planned: [
        { title: "Job lifecycle", desc: "Open → assigned → in progress → completed, with full audit trail." },
        { title: "Parts & labour", desc: "Reserve spares, log hours and capture downtime cost." },
        { title: "Assignment board", desc: "Drag work between technicians and shifts with workload checks." },
        { title: "Digital sign-off", desc: "Checklist completion, photos and supervisor approval." }
      ]
    },
    {
      id: "assets",
      label: "Assets",
      group: "Assets & Inventory",
      icon: "box",
      description: "The equipment register — identity, hierarchy, health and history.",
      image: img("photo-1581092335397-9583eb92d232", 900, 600),
      planned: [
        { title: "Asset registry", desc: "Tag, category, criticality, location and warranty details." },
        { title: "Asset hierarchy", desc: "Plant → line → machine → component relationships." },
        { title: "QR / barcode labels", desc: "Scan-to-open asset, history or request form." },
        { title: "Health & downtime", desc: "MTBF, MTTR, availability and cost of ownership per asset." }
      ]
    },
    {
      id: "locations",
      label: "Location / Area",
      group: "Assets & Inventory",
      icon: "map-pin",
      description: "Structure the plant into areas, rooms and functional locations.",
      image: img("photo-1486406146926-c627a92ad1ab", 900, 600),
      planned: [
        { title: "Location tree", desc: "Multi-plant hierarchy down to line and equipment position." },
        { title: "Area ownership", desc: "Assign supervisors, crews and default cost centres." },
        { title: "Asset mapping", desc: "See every asset and open job inside a selected area." },
        { title: "Floor plans", desc: "Pin equipment onto uploaded layout drawings." }
      ]
    },
    {
      id: "spareparts",
      label: "Sparepart",
      group: "Assets & Inventory",
      icon: "package",
      description: "Stock levels, reorder points and part movement across stores.",
      image: img("photo-1553413077-190dd305871c", 900, 600),
      planned: [
        { title: "Inventory register", desc: "Part numbers, bin locations, units and preferred vendors." },
        { title: "Reorder alerts", desc: "Min / max levels with automatic purchase suggestions." },
        { title: "Stock movements", desc: "Receive, issue, transfer and return with full traceability." },
        { title: "Barcode issuing", desc: "Scan parts to a work order and deduct stock instantly." }
      ]
    },
    {
      id: "meters",
      label: "Meters",
      group: "Assets & Inventory",
      icon: "gauge",
      description: "Readings and running hours that trigger maintenance at the right time.",
      image: img("photo-1581092580497-e0d23cbdf1dc", 900, 600),
      planned: [
        { title: "Meter registry", desc: "Counters, gauges and running-hour meters per asset." },
        { title: "Reading capture", desc: "Manual entry, import or IoT feed with validation rules." },
        { title: "Threshold rules", desc: "Generate work orders when a limit or delta is crossed." },
        { title: "Trend analysis", desc: "Consumption and condition trends against baseline." }
      ]
    },
    {
      id: "ptw",
      label: "Permit To Work",
      group: "Compliance",
      icon: "shield-check",
      badge: "2",
      badgeTone: "danger",
      description: "Control high-risk work with permits, isolation and approvals.",
      image: img("photo-1581093588401-fbb62a02f120", 900, 600),
      planned: [
        { title: "Permit types", desc: "Hot work, confined space, work at height, electrical isolation." },
        { title: "Isolation / LOTO", desc: "Lock-out points, tag register and energy source checks." },
        { title: "Approval chain", desc: "Requester, area authority, safety officer and issuer sign-off." },
        { title: "Validity & extension", desc: "Live permit status, expiry alerts and controlled extensions." }
      ]
    },
    {
      id: "projects",
      label: "Project Management",
      group: "Operations",
      icon: "folder-kanban",
      description: "Track improvement and shutdown projects alongside daily work.",
      image: img("photo-1454165804606-c3d57bc86b40", 900, 600),
      planned: [
        { title: "Project plans", desc: "Phases, milestones and deliverables with owners." },
        { title: "Budget tracking", desc: "Approved vs committed vs actual spend per project." },
        { title: "Task board", desc: "Kanban and timeline views linked to maintenance jobs." },
        { title: "Shutdown coordination", desc: "Group work orders, contractors and permits into one event." }
      ]
    },
    {
      id: "vendors",
      label: "Vendor Management",
      group: "Operations",
      icon: "handshake",
      description: "Contractors and suppliers, their contracts and their performance.",
      image: img("photo-1521737604893-d14cc237f11d", 900, 600),
      planned: [
        { title: "Vendor directory", desc: "Contacts, services, certifications and coverage areas." },
        { title: "Contracts", desc: "Terms, rates, validity and renewal reminders." },
        { title: "Performance scorecards", desc: "Response time, quality and cost per vendor." },
        { title: "Contractor access", desc: "Limited portal access for assigned jobs and permits." }
      ]
    },
    {
      id: "administration",
      label: "Administration",
      group: "System",
      icon: "users",
      description: "Users, roles, permissions and the audit trail behind every action.",
      image: img("photo-1497366216548-37526070297c", 900, 600),
      planned: [
        { title: "Users & teams", desc: "Crews, trades, shifts and reporting structure." },
        { title: "Roles & permissions", desc: "Granular access by module, plant and record scope." },
        { title: "Audit trail", desc: "Who changed what, when and from where." },
        { title: "Single sign-on", desc: "Directory sync and SSO policy for the organisation." }
      ]
    },
    {
      id: "settings",
      label: "Settings & Admin Access",
      group: "System",
      icon: "settings-2",
      description: "Organisation profile, numbering, notifications and integrations.",
      image: img("photo-1497215728101-856f4ea42174", 900, 600),
      planned: [
        { title: "Organisation profile", desc: "Plants, shifts, currency, time zone and working calendar." },
        { title: "Numbering & statuses", desc: "Work order sequences, custom statuses and priorities." },
        { title: "Notifications", desc: "Email, mobile push and escalation rules per event." },
        { title: "Integrations", desc: "ERP, procurement, IoT gateways and API keys." }
      ]
    }
  ];

  /* ---------- Session ---------- */
  const user = {
    name: "Muhd Zulfariz",
    role: "Maintenance Manager",
    avatar: img("photo-1500648767791-00dcc994a43e", 96, 96)
  };

  const org = {
    name: "Kossan Rubber Industries",
    plant: "Plant 1 · Klang",
    shift: "Shift A · 07:00 – 19:00",
    linesRunning: 5,
    linesTotal: 6
  };

  /* ---------- Dashboard KPIs ---------- */
  const kpis = [
    {
      label: "Open work orders",
      value: 128,
      delta: "+12",
      deltaDir: "up",
      deltaTone: "danger",
      icon: "clipboard-list",
      hint: "24 due today · 5 overdue",
      spark: [42, 48, 45, 56, 52, 64, 60, 71, 68, 79, 74, 86]
    },
    {
      label: "PM compliance",
      value: 94.2,
      unit: "%",
      delta: "+2.1%",
      deltaDir: "up",
      deltaTone: "success",
      icon: "repeat",
      hint: "Target 95% · 6 tasks due this week",
      spark: [72, 76, 74, 80, 83, 81, 86, 88, 90, 89, 93, 94]
    },
    {
      label: "Mean time to repair",
      value: 3.4,
      unit: "hrs",
      delta: "−0.6",
      deltaDir: "down",
      deltaTone: "success",
      icon: "timer",
      hint: "Best this quarter · vs 4.0 hrs last month",
      spark: [62, 58, 60, 52, 49, 50, 44, 40, 42, 37, 35, 33]
    },
    {
      label: "Assets down",
      value: 6,
      delta: "+3",
      deltaDir: "up",
      deltaTone: "danger",
      icon: "triangle-alert",
      hint: "1 critical · 2 awaiting spare parts",
      spark: [2, 3, 2, 4, 3, 5, 4, 3, 5, 4, 5, 6]
    }
  ];

  /* ---------- Work order mix ---------- */
  const woStatus = [
    { label: "In progress", value: 26, color: "#4f46e5" },
    { label: "Open", value: 48, color: "#0ea5e9" },
    { label: "On hold", value: 9, color: "#f59e0b" },
    { label: "Completed", value: 65, color: "#10b981" }
  ];

  /* ---------- PM compliance trend ---------- */
  const compliance = [
    { label: "Jul", value: 88 },
    { label: "Aug", value: 91 },
    { label: "Sep", value: 89 },
    { label: "Oct", value: 93 },
    { label: "Nov", value: 92 },
    { label: "Dec", value: 94.2, current: true }
  ];

  const pmSplit = [
    { label: "Completed on time", value: 62, color: "#10b981" },
    { label: "Completed late", value: 7, color: "#f59e0b" },
    { label: "Overdue", value: 5, color: "#ef4444" },
    { label: "Scheduled ahead", value: 18, color: "#c7d2fe" }
  ];

  /* ---------- Assets ---------- */
  const assets = [
    {
      tag: "AST-1001",
      name: "Dipping Line 01",
      location: "Plant 1 · Line A",
      status: "Running",
      tone: "success",
      health: 92,
      image: img("photo-1581091226825-a6a2a5aee158", 160, 160)
    },
    {
      tag: "AST-1042",
      name: "Boiler B-02",
      location: "Utilities · Boiler room",
      status: "Attention",
      tone: "warning",
      health: 68,
      image: img("photo-1504328345606-18bbc8c9d7d1", 160, 160)
    },
    {
      tag: "AST-1018",
      name: "Air Compressor C-01",
      location: "Utilities · Compressor bay",
      status: "Running",
      tone: "success",
      health: 88,
      image: img("photo-1537462715879-360eeb61a0ad", 160, 160)
    },
    {
      tag: "AST-1067",
      name: "Packing Machine PK-07",
      location: "Plant 2 · Packing",
      status: "Down",
      tone: "danger",
      health: 41,
      image: img("photo-1581092335397-9583eb92d232", 160, 160)
    }
  ];

  /* ---------- Upcoming PM ---------- */
  const upcomingPM = [
    {
      title: "Quarterly boiler inspection",
      asset: "Boiler B-02",
      due: "Today · 09:00",
      day: "09",
      month: "Dec",
      today: true,
      frequency: "Quarterly",
      owner: "Lim Wei Jie",
      avatar: img("photo-1507003211169-0a1dd7228f2d", 64, 64),
      tone: "danger"
    },
    {
      title: "Dipping line belt lubrication",
      asset: "Dipping Line 01",
      due: "Tomorrow · 08:00",
      day: "10",
      month: "Dec",
      frequency: "Weekly",
      owner: "Aiman Hakim",
      avatar: img("photo-1519085360753-af0119f7cbe7", 64, 64),
      tone: "warning"
    },
    {
      title: "Compressor filter replacement",
      asset: "Air Compressor C-01",
      due: "Fri · 10:30",
      day: "11",
      month: "Dec",
      frequency: "Monthly",
      owner: "Siti Nurhaliza",
      avatar: img("photo-1494790108377-be9c29b29330", 64, 64),
      tone: "info"
    },
    {
      title: "Chiller condenser cleaning",
      asset: "Chiller CH-04",
      due: "Mon · 14:00",
      day: "14",
      month: "Dec",
      frequency: "Quarterly",
      owner: "Raj Kumar",
      avatar: img("photo-1544005313-94ddf0286df2", 64, 64),
      tone: "neutral"
    },
    {
      title: "Fire pump flow test",
      asset: "Fire Pump FP-01",
      due: "Wed · 09:00",
      day: "16",
      month: "Dec",
      frequency: "Monthly",
      owner: "Hafiz Rahman",
      avatar: img("photo-1438761681033-6461ffad8d80", 64, 64),
      tone: "neutral"
    }
  ];

  /* ---------- Recent work orders ---------- */
  const workOrders = [
    {
      id: "WO-2481",
      title: "Replace worn conveyor belt",
      asset: "Packing Machine PK-07",
      type: "Corrective",
      priority: "Critical",
      priorityTone: "danger",
      status: "In progress",
      statusTone: "brand",
      owner: "Aiman Hakim",
      avatar: img("photo-1519085360753-af0119f7cbe7", 64, 64),
      due: "Today · 12:00",
      sla: "2h left",
      slaTone: "danger",
      age: "4h",
      location: "Plant 2 · Packing",
      description:
        "Conveyor belt on the primary packing lane is frayed at the drive end and slipping under load. Line stopped, temporary manual packing in place.",
      steps: [
        ["Request raised", "Aiman Hakim · 06:20", "done"],
        ["Approved & assigned", "Supervisor · 06:35", "done"],
        ["Isolation & LOTO", "Permit PTW-0912 · 07:05", "done"],
        ["Belt replacement", "In progress · parts issued", "active"],
        ["Test run & sign-off", "Pending", ""]
      ]
    },
    {
      id: "WO-2480",
      title: "Boiler pressure valve leak",
      asset: "Boiler B-02",
      type: "Corrective",
      priority: "High",
      priorityTone: "warning",
      status: "Open",
      statusTone: "info",
      owner: "Lim Wei Jie",
      avatar: img("photo-1507003211169-0a1dd7228f2d", 64, 64),
      due: "Today · 15:00",
      sla: "6h left",
      slaTone: "warning",
      age: "2h",
      location: "Utilities · Boiler room",
      description:
        "Slow steam leak detected at the pressure relief valve body. Boiler derated to 70% output while the spare valve is prepared.",
      steps: [
        ["Request raised", "Shift supervisor · 07:15", "done"],
        ["Assigned", "Lim Wei Jie · 07:30", "active"],
        ["Shutdown & isolation", "Pending PTW", ""],
        ["Valve replacement", "Pending", ""],
        ["Pressure test & sign-off", "Pending", ""]
      ]
    },
    {
      id: "WO-2479",
      title: "Monthly PM — chiller service",
      asset: "Chiller CH-04",
      type: "Preventive",
      priority: "Medium",
      priorityTone: "info",
      status: "Completed",
      statusTone: "success",
      owner: "Raj Kumar",
      avatar: img("photo-1544005313-94ddf0286df2", 64, 64),
      due: "Yesterday · 16:00",
      sla: "On time",
      slaTone: "success",
      age: "1d",
      location: "Utilities · Chiller yard",
      description:
        "Scheduled monthly service completed. Condenser coils cleaned, refrigerant pressure checked, filter replaced and readings logged.",
      steps: [
        ["PM generated", "Schedule · 01 Dec", "done"],
        ["Assigned", "Raj Kumar · 07:00", "done"],
        ["Service completed", "15:10 · checklist 100%", "done"],
        ["Supervisor sign-off", "16:00 · Hafiz Rahman", "done"]
      ]
    },
    {
      id: "WO-2478",
      title: "Mixer impeller vibration",
      asset: "Latex Mixer MX-03",
      type: "Corrective",
      priority: "High",
      priorityTone: "warning",
      status: "On hold",
      statusTone: "warning",
      owner: "Siti Nurhaliza",
      avatar: img("photo-1494790108377-be9c29b29330", 64, 64),
      due: "Tomorrow · 10:00",
      sla: "On hold",
      slaTone: "neutral",
      age: "1d",
      location: "Plant 1 · Latex prep",
      description:
        "Vibration above 7.1 mm/s at the impeller bearing. Work paused until the replacement bearing kit arrives from the store.",
      steps: [
        ["Request raised", "Operator · 08:40", "done"],
        ["Inspection", "Bearing wear confirmed", "done"],
        ["Awaiting spare part", "Bearing kit BR-2204 · ETA tomorrow", "active"],
        ["Replacement & alignment", "Pending", ""],
        ["Vibration test", "Pending", ""]
      ]
    },
    {
      id: "WO-2477",
      title: "Dipping line sensor fault",
      asset: "Dipping Line 01",
      type: "Corrective",
      priority: "Medium",
      priorityTone: "info",
      status: "Completed",
      statusTone: "success",
      owner: "Hafiz Rahman",
      avatar: img("photo-1438761681033-6461ffad8d80", 64, 64),
      due: "07 Dec · 17:00",
      sla: "On time",
      slaTone: "success",
      age: "2d",
      location: "Plant 1 · Line A",
      description:
        "Proximity sensor intermittently failing, causing false jam stops. Sensor replaced and line tested through 200 cycles.",
      steps: [
        ["Fault reported", "Line leader · 14:10", "done"],
        ["Sensor replaced", "16:20", "done"],
        ["Test run", "200 cycles passed", "done"],
        ["Closed", "Hafiz Rahman · 17:00", "done"]
      ]
    }
  ];

  /* ---------- Technicians ---------- */
  const technicians = [
    { name: "Aiman Hakim", role: "Mechanical · Shift A", open: 7, load: 88, avatar: img("photo-1519085360753-af0119f7cbe7", 64, 64) },
    { name: "Lim Wei Jie", role: "Boiler & utilities", open: 5, load: 71, avatar: img("photo-1507003211169-0a1dd7228f2d", 64, 64) },
    { name: "Siti Nurhaliza", role: "Electrical · Shift A", open: 4, load: 58, avatar: img("photo-1494790108377-be9c29b29330", 64, 64) },
    { name: "Raj Kumar", role: "HVAC & chiller", open: 3, load: 46, avatar: img("photo-1544005313-94ddf0286df2", 64, 64) },
    { name: "Hafiz Rahman", role: "Supervisor · Shift A", open: 2, load: 32, avatar: img("photo-1438761681033-6461ffad8d80", 64, 64) }
  ];

  /* ---------- Alerts ---------- */
  const alerts = [
    { icon: "calendar-clock", tone: "danger", title: "PM tasks overdue", meta: "Oldest 4 days past due", count: 5 },
    { icon: "package-search", tone: "warning", title: "Spare parts below reorder point", meta: "3 on critical equipment", count: 8 },
    { icon: "shield-alert", tone: "warning", title: "Permits expiring in 24 hours", meta: "PTW-0908, PTW-0912", count: 2 },
    { icon: "gauge", tone: "info", title: "Meters past threshold", meta: "Auto work orders suggested", count: 3 }
  ];

  const notifications = [
    { icon: "user-plus", tone: "info", text: "<b>Aiman Hakim</b> accepted WO-2481", time: "8 min ago" },
    { icon: "triangle-alert", tone: "danger", text: "<b>Boiler B-02</b> reported a steam leak", time: "42 min ago" },
    { icon: "check-check", tone: "success", text: "<b>Raj Kumar</b> completed WO-2479", time: "1 hr ago" },
    { icon: "package", tone: "warning", text: "<b>8 parts</b> dropped below reorder point", time: "2 hrs ago" }
  ];

  CMMS.data = {
    org,
    user,
    modules,
    kpis,
    woStatus,
    compliance,
    pmSplit,
    assets,
    upcomingPM,
    workOrders,
    technicians,
    alerts,
    notifications,
    heroImage: img("photo-1586528116311-ad8dd3c8310d", 1400, 700)
  };

  CMMS.img = img;
})();
