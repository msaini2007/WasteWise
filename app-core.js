/**
 * WasteWise App - Core Utility & Shared State Engine
 * Manages themes, persistent state (Reports, Bins, Trucks, AI Scans),
 * Toast notifications, and Speech Synthesis.
 */

// Default Seed Data
const DEFAULT_REPORTS = [
  {
    id: "TKT-8921",
    category: "Plastic / Dry Waste",
    location: "Sector 14, Main Market",
    lat: 29.1512,
    lng: 75.7247,
    urgency: "High",
    description: "Plastic bottles and boxes overflowing near public park gate.",
    status: "Pending",
    date: new Date(Date.now() - 3600000 * 2).toLocaleString(),
    image: null
  },
  {
    id: "TKT-3104",
    category: "Wet / Organic Waste",
    location: "Green Avenue, Block C",
    lat: 29.1462,
    lng: 75.7187,
    urgency: "Medium",
    description: "Organic food waste container needs early pickup.",
    status: "In Progress",
    assignedTruck: "Truck #SW-102",
    date: new Date(Date.now() - 3600000 * 5).toLocaleString(),
    image: null
  },
  {
    id: "TKT-4812",
    category: "Overflowing Bin",
    location: "Central Bus Station",
    lat: 29.1542,
    lng: 75.7287,
    urgency: "Emergency",
    description: "Public smart bin is completely filled and spilling.",
    status: "Resolved",
    date: new Date(Date.now() - 3600000 * 12).toLocaleString(),
    image: null
  }
];

const DEFAULT_BINS = [
  { id: "SW-01", name: "Smart Bin #SW-01", location: "Sector 14 Market", latOffset: 0.004, lngOffset: 0.004, fillLevel: 85, priority: "High", type: "Plastic" },
  { id: "SW-02", name: "Smart Bin #SW-02", location: "City Park Entrance", latOffset: -0.003, lngOffset: 0.003, fillLevel: 45, priority: "Medium", type: "Organic" },
  { id: "SW-03", name: "Smart Bin #SW-03", location: "Railway Station Road", latOffset: 0.002, lngOffset: -0.005, fillLevel: 25, priority: "Normal", type: "Paper" }
];

const DEFAULT_TRUCK = {
  id: "SW-102",
  name: "Garbage Truck #SW-102",
  driver: "Rajesh Kumar (+91 98765 43210)",
  status: "Active",
  route: "Sector 14 → Sector 15 → City Center",
  capacity: "68%",
  eta: "10 mins",
  latOffset: 0.006,
  lngOffset: -0.003
};

class SmartWasteApp {
  constructor() {
    this.initStorage();
    this.initTheme();
    this.setupGlobalEvents();
  }

  /* --- Storage Management --- */
  initStorage() {
    if (!localStorage.getItem("sw_reports")) {
      localStorage.setItem("sw_reports", JSON.stringify(DEFAULT_REPORTS));
    }
    if (!localStorage.getItem("sw_bins")) {
      localStorage.setItem("sw_bins", JSON.stringify(DEFAULT_BINS));
    }
    if (!localStorage.getItem("sw_truck")) {
      localStorage.setItem("sw_truck", JSON.stringify(DEFAULT_TRUCK));
    }
    if (!localStorage.getItem("sw_ai_scans")) {
      localStorage.setItem("sw_ai_scans", JSON.stringify([]));
    }
    if (!localStorage.getItem("sw_theme")) {
      localStorage.setItem("sw_theme", "emerald");
    }
  }

  getReports() {
    try {
      return JSON.parse(localStorage.getItem("sw_reports")) || DEFAULT_REPORTS;
    } catch (e) {
      return DEFAULT_REPORTS;
    }
  }

  saveReports(reports) {
    localStorage.setItem("sw_reports", JSON.stringify(reports));
    window.dispatchEvent(new Event("sw_reports_updated"));
  }

  addReport(reportData) {
    const reports = this.getReports();
    const normalized = {
      ...reportData,
      id: reportData.id || this.generateTicketId(),
      date: reportData.date || new Date().toLocaleString(),
      status: reportData.status || "Pending"
    };
    reports.unshift(normalized);
    this.saveReports(reports);
    this.showToast(`Report #${normalized.id} submitted successfully!`, "success");
  }

  updateReportStatus(ticketId, newStatus, assignedTruck = null) {
    const reports = this.getReports();
    const index = reports.findIndex(r => r.id === ticketId);
    if (index !== -1) {
      reports[index].status = newStatus;
      if (assignedTruck) reports[index].assignedTruck = assignedTruck;
      this.saveReports(reports);
      this.showToast(`Ticket #${ticketId} status updated to: ${newStatus}`, "info");
      return true;
    }
    return false;
  }

  deleteReport(ticketId) {
    let reports = this.getReports();
    reports = reports.filter(r => r.id !== ticketId);
    this.saveReports(reports);
    this.showToast(`Report #${ticketId} removed`, "warning");
  }

  getBins() {
    try {
      const bins = JSON.parse(localStorage.getItem("sw_bins")) || DEFAULT_BINS;
      return bins.filter(bin => bin.id !== "SW-04");
    } catch (e) {
      return DEFAULT_BINS;
    }
  }

  getTruck() {
    try {
      return JSON.parse(localStorage.getItem("sw_truck")) || DEFAULT_TRUCK;
    } catch (e) {
      return DEFAULT_TRUCK;
    }
  }

  saveTruck(truckObj) {
    localStorage.setItem("sw_truck", JSON.stringify(truckObj));
    window.dispatchEvent(new Event("sw_truck_updated"));
  }

  getAIScans() {
    try {
      return JSON.parse(localStorage.getItem("sw_ai_scans")) || [];
    } catch (e) {
      return [];
    }
  }

  addAIScan(scanItem) {
    const scans = this.getAIScans();
    scans.unshift(scanItem);
    if (scans.length > 20) scans.pop(); // keep last 20
    localStorage.setItem("sw_ai_scans", JSON.stringify(scans));
  }


  escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[ch]));
  }

  generateTicketId() {
    const existing = new Set(this.getReports().map(r => r.id));
    let id;
    do { id = "TKT-" + Math.floor(1000 + Math.random() * 9000); } while (existing.has(id));
    return id;
  }

  getStats() {
    const reports = this.getReports();
    const bins = this.getBins();
    return {
      totalReports: reports.length,
      pending: reports.filter(r => r.status === "Pending").length,
      inProgress: reports.filter(r => r.status === "In Progress").length,
      resolved: reports.filter(r => r.status === "Resolved").length,
      highPriorityBins: bins.filter(b => b.fillLevel >= 70).length,
      averageBinFill: bins.length ? Math.round(bins.reduce((a,b) => a+b.fillLevel,0)/bins.length) : 0
    };
  }

  updateBin(binId, patch) {
    const bins = this.getBins();
    const i = bins.findIndex(b => b.id === binId);
    if (i === -1) return false;
    bins[i] = { ...bins[i], ...patch };
    localStorage.setItem("sw_bins", JSON.stringify(bins));
    window.dispatchEvent(new Event("sw_bins_updated"));
    return true;
  }

  resetDemoData() {
    ["sw_reports","sw_bins","sw_truck","sw_ai_scans"].forEach(k => localStorage.removeItem(k));
    this.initStorage();
    window.dispatchEvent(new Event("sw_reports_updated"));
    window.dispatchEvent(new Event("sw_bins_updated"));
    window.dispatchEvent(new Event("sw_truck_updated"));
    this.showToast("Demo data restored successfully", "success");
  }

  /* --- Theme Switcher --- */
  initTheme() {
    const savedTheme = localStorage.getItem("sw_theme") || "emerald";
    this.setTheme(savedTheme, false);
  }

  setTheme(themeName, showNotification = true) {
    document.documentElement.setAttribute("data-theme", themeName);
    document.body.setAttribute("data-theme", themeName);
    localStorage.setItem("sw_theme", themeName);

    // Update active dropdown/toggle icon state if elements exist
    const themeSelect = document.getElementById("themeSelect");
    if (themeSelect) themeSelect.value = themeName;

    if (showNotification) {
      const names = {
        emerald: "🌱 Eco Emerald",
        dark: "🌙 Cyber Dark",
        ocean: "🌊 Ocean Breeze",
        solar: "☀️ Sunset Solar"
      };
      this.showToast(`Theme changed to ${names[themeName] || themeName}`, "info");
    }
  }

  /* --- UI Helpers & Notifications --- */
  showToast(message, type = "info", duration = 3500) {
    let container = document.getElementById("toast-container");
    if (!container) {
      container = document.createElement("div");
      container.id = "toast-container";
      container.className = "toast-container";
      document.body.appendChild(container);
    }

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    
    const icons = {
      success: "✅",
      error: "❌",
      warning: "⚠️",
      info: "ℹ️"
    };

    toast.innerHTML = `
      <span class="toast-icon">${icons[type] || "🔔"}</span>
      <span class="toast-msg">${message}</span>
      <button class="toast-close" onclick="this.parentElement.remove()">&times;</button>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add("show");
    }, 10);

    setTimeout(() => {
      toast.classList.remove("show");
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  /* --- Text-to-Speech (TTS) Voice Assistant --- */
  speakText(text) {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel(); // Stop ongoing speech
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
      this.showToast("🔊 Voice playing guidelines...", "info", 2000);
    } else {
      this.showToast(text, "info", 5000);
    }
  }

  /* --- Setup Global UI Events --- */
  setupGlobalEvents() {
    document.addEventListener("DOMContentLoaded", () => {
      // Re-apply theme on DOM ready
      this.initTheme();

      // Mobile Menu Toggle logic
      const menuBtn = document.getElementById("mobileMenuBtn");
      const navLinks = document.getElementById("navLinks");
      if (menuBtn && navLinks) {
        menuBtn.addEventListener("click", () => {
          navLinks.classList.toggle("active");
        });
      }
    });
  }
}

// Global Singleton Instance
window.swApp = new SmartWasteApp();
