(function () {
  window.FM = window.FM || {};
  const SVG_MAP = {
    "futsal-ball": '<circle cx="12" cy="12" r="9.5" /> <polygon points="12 7.5 15.8 10.3 14.3 14.7 9.7 14.7 8.2 10.3" /> <path d="M12 7.5V2.7" /> <path d="M15.8 10.3l4.6-1.5" /> <path d="M14.3 14.7l2.9 4" /> <path d="M9.7 14.7l-2.9 4" /> <path d="M8.2 10.3L3.6 8.8" />',
    "home": '<path d="M3 10.5L12 3l9 7.5" /> <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" /> <path d="M9.5 21v-6h5v6" />',
    "users": '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /> <circle cx="9" cy="7" r="3.5" /> <path d="M22 21v-2a4 4 0 0 0-3-3.87" /> <path d="M16 3.5a3.5 3.5 0 0 1 0 6.8" />',
    "calendar": '<rect x="3" y="4.5" width="18" height="16.5" rx="2" /> <path d="M16 2.5v4" /> <path d="M8 2.5v4" /> <path d="M3 9.5h18" /> <path d="M8 14h.01" /> <path d="M12 14h.01" /> <path d="M16 14h.01" />',
    "trophy": '<path d="M7 4h10v5a5 5 0 0 1-10 0V4z" /> <path d="M7 6H4.5a1.5 1.5 0 0 0-1.5 1.5V8a3.5 3.5 0 0 0 3.5 3.5H7" /> <path d="M17 6h2.5A1.5 1.5 0 0 1 21 7.5V8a3.5 3.5 0 0 1-3.5 3.5H17" /> <path d="M12 14v4" /> <path d="M8 21h8" /> <path d="M9.5 18h5" />',
    "transfer": '<path d="M17 2l4 4-4 4" /> <path d="M3 11V9a4 4 0 0 1 4-4h14" /> <path d="M7 22l-4-4 4-4" /> <path d="M21 13v2a4 4 0 0 1-4 4H3" />',
    "news": '<path d="M4 4h13a1 1 0 0 1 1 1v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4z" /> <path d="M18 8h2a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2h-1" /> <path d="M8 8h6" /> <path d="M8 12h6" /> <path d="M8 16h4" />',
    "settings": '<circle cx="12" cy="12" r="3" /> <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.41 1.09H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />',
    "logout": '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /> <polyline points="16 17 21 12 16 7" /> <line x1="21" y1="12" x2="9" y2="12" />',
    "money": '<circle cx="12" cy="12" r="9" /> <path d="M14.5 9a2.5 2.5 0 0 0-2.5-2h-1a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4h-1a2.5 2.5 0 0 1-2.5-2" /> <path d="M12 5.5v13" />',
    "bell": '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /> <path d="M13.73 21a2 2 0 0 1-3.46 0" />',
    "warning": '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /> <line x1="12" y1="9" x2="12" y2="13" /> <line x1="12" y1="17" x2="12.01" y2="17" />',
    "flame": '<path d="M12 2.5c2 3 5.5 5.5 5.5 10a5.5 5.5 0 1 1-11 0c0-2.2 1-4.1 2.3-5.6.2 1.8 1.2 2.8 2.2 3.1-.5-2.5 0-5 1-7.5z" />',
    "lock": '<rect x="4" y="11" width="16" height="10" rx="2" /> <path d="M8 11V7a4 4 0 0 1 8 0v4" />',
    "unlock": '<rect x="4" y="11" width="16" height="10" rx="2" /> <path d="M8 11V7a4 4 0 0 1 7.6-1.7" />',
    "check": '<polyline points="20 6 9 17 4 12" />',
    "check-circle": '<circle cx="12" cy="12" r="9" /> <polyline points="9 12 11.2 14.2 15.5 9.8" />',
    "close": '<circle cx="12" cy="12" r="9" /> <line x1="15" y1="9" x2="9" y2="15" /> <line x1="9" y1="9" x2="15" y2="15" />',
    "handshake": '<path d="M11 17l-1.5 1.5a2.12 2.12 0 0 1-3 0l-3-3a2.12 2.12 0 0 1 0-3L6 10" /> <path d="M13 7l1.5-1.5a2.12 2.12 0 0 1 3 0l3 3a2.12 2.12 0 0 1 0 3L18 14" /> <path d="M6 10l4-4 4 4" /> <path d="M18 14l-4 4-4-4" />',
    "hourglass": '<path d="M6 3h12" /> <path d="M6 21h12" /> <path d="M7 3v4.5a5 5 0 0 0 2.5 4.33L12 13.33l2.5-1.5A5 5 0 0 0 17 7.5V3" /> <path d="M7 21v-4.5a5 5 0 0 1 2.5-4.33L12 10.67l2.5 1.5A5 5 0 0 1 17 16.5V21" />',
    "pen": '<path d="M12 20h9" /> <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />',
    "party": '<path d="M4 20l4.5-11 6.5 6.5L4 20z" /> <path d="M14 4l1.5 2.5" /> <path d="M19 9l2-1" /> <path d="M19 14l2 1.5" /> <path d="M9.5 3.5l.5 2" />',
    "heart": '<path d="M20.84 5.61a5.2 5.2 0 0 0-7.36 0L12 7.09l-1.48-1.48a5.2 5.2 0 0 0-7.36 7.36l1.48 1.48L12 21.8l7.36-7.35 1.48-1.48a5.2 5.2 0 0 0 0-7.36z" />',
    "chat": '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />',
    "medical": '<rect x="3" y="5" width="18" height="14" rx="2" /> <path d="M12 9v6" /> <path d="M9 12h6" />',
    "siren": '<path d="M7 18v-6a5 5 0 0 1 10 0v6" /> <path d="M5 18h14" /> <path d="M12 3v2" /> <path d="M4.5 7.5l1.5 1.5" /> <path d="M19.5 7.5L18 9" />',
    "chart-bar": '<path d="M4 20h16" /> <rect x="6" y="12" width="3" height="8" rx="0.5" /> <rect x="10.5" y="7" width="3" height="13" rx="0.5" /> <rect x="15" y="4" width="3" height="16" rx="0.5" />',
    "chart-up": '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17" /> <polyline points="16 7 22 7 22 13" />',
    "star": '<polygon points="12 2.5 14.9 8.4 21.4 9.3 16.7 13.9 17.8 20.4 12 17.3 6.2 20.4 7.3 13.9 2.6 9.3 9.1 8.4 12 2.5" />',
    "sparkle": '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" /> <path d="M18.5 16.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z" />',
    "bolt": '<polygon points="13 2 4 14 11 14 10 22 20 10 13 10 13 2" />',
    "medal": '<circle cx="12" cy="14.5" r="5.5" /> <path d="M8.5 9.8L6 3h4l2 4.5" /> <path d="M15.5 9.8L18 3h-4l-2 4.5" />',
    "tie": '<path d="M9 3h6l-1.5 4h-3L9 3z" /> <path d="M10.5 7l-1.5 9 3 5 3-5-1.5-9" />',
    "stadium": '<ellipse cx="12" cy="9" rx="9" ry="4" /> <path d="M3 9v6c0 2.2 4 4 9 4s9-1.8 9-4V9" /> <path d="M8 18.5v-4a4 4 0 0 1 8 0v4" />',
    "rocket": '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" /> <path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" /> <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" /> <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />',
    "search": '<circle cx="11" cy="11" r="7" /> <line x1="20" y1="20" x2="16" y2="16" />',
    "dumbbell": '<path d="M6.5 7.5v9" /> <path d="M17.5 7.5v9" /> <path d="M3.5 9.5v5" /> <path d="M20.5 9.5v5" /> <path d="M6.5 12h11" />',
    "spa": '<path d="M12 4c2.2 2.5 3.5 5 3.5 7.5a3.5 3.5 0 0 1-7 0C8.5 9 9.8 6.5 12 4z" /> <path d="M5.5 13.5c2 0 3.8 1.1 4.8 2.8" /> <path d="M18.5 13.5c-2 0-3.8 1.1-4.8 2.8" /> <path d="M4 20h16" />',
    "briefcase": '<rect x="3" y="7" width="18" height="13" rx="2" /> <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /> <path d="M3 13h18" />',
    "clipboard": '<rect x="5" y="4" width="14" height="17" rx="2" /> <path d="M9 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1" /> <path d="M9 10h6" /> <path d="M9 14h6" />',
    "file": '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /> <polyline points="14 3 14 9 20 9" />',
    "video": '<rect x="2" y="6" width="14" height="12" rx="2" /> <polygon points="16 10 22 7 22 17 16 14 16 10" />',
    "target": '<circle cx="12" cy="12" r="9" /> <circle cx="12" cy="12" r="5" /> <circle cx="12" cy="12" r="1.5" />',
    "flag-br": '<rect x="2.5" y="5" width="19" height="14" rx="2" /> <polygon points="12 7.5 18.5 12 12 16.5 5.5 12 12 7.5" /> <circle cx="12" cy="12" r="2.2" />',
    "download": '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /> <polyline points="7 10 12 15 17 10" /> <line x1="12" y1="15" x2="12" y2="3" />',
  };

  function icon(name, cls = "") {
    const body = SVG_MAP[name];
    if (!body) return "";
    const classes = cls ? `qf-icon ${cls}` : "qf-icon";
    return `<svg class="${classes}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  window.FM.Icons = { get: icon, SVG_MAP };
})();
