(() => {
  "use strict";

  const tabPanels = document.querySelectorAll(".tab-panel");
  const tabTriggers = document.querySelectorAll("[data-tab]");
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const mobileDrawer = document.getElementById("mobileDrawer");

  function switchTab(tabName) {
    const targetId = `tab-${tabName}`;
    const targetPanel = document.getElementById(targetId);
    if (!targetPanel) return;

    tabPanels.forEach((panel) => {
      panel.classList.toggle("active", panel.id === targetId);
    });

    document.querySelectorAll(".nav-link[data-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });

    if (mobileDrawer) {
      mobileDrawer.classList.remove("open");
    }

    if (history.replaceState) {
      history.replaceState(null, "", `#${tabName}`);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  tabTriggers.forEach((trigger) => {
    trigger.addEventListener("click", (e) => {
      const tab = trigger.dataset.tab;
      if (!tab) return;
      if (trigger.tagName === "A") {
        e.preventDefault();
      }
      switchTab(tab);
    });
  });

  if (mobileMenuBtn && mobileDrawer) {
    mobileMenuBtn.addEventListener("click", () => {
      mobileDrawer.classList.toggle("open");
    });
  }

  // Load initial tab from URL hash if present
  const initialHash = window.location.hash.replace("#", "").toLowerCase();
  if (["home", "download", "contact"].includes(initialHash)) {
    switchTab(initialHash);
  }

  // =========================================================================
  // APK RELEASES LOADER (Reads directly from #apk-releases in index.html)
  // =========================================================================
  function loadReleases() {
    const raw = document.getElementById("apk-releases");
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw.textContent);
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      console.error("Failed to parse #apk-releases JSON:", err);
      return [];
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  const releases = loadReleases();
  const latestRelease = releases[0] || null;

  const kaliLatestLabel = document.getElementById("kaliLatestLabel");
  const releaseCountBadge = document.getElementById("releaseCountBadge");
  const kaliDetailPanel = document.getElementById("kaliDetailPanel");
  const releasesList = document.getElementById("releasesList");
  const kaliCards = document.querySelectorAll(".kali-card");

  if (kaliLatestLabel && latestRelease) {
    kaliLatestLabel.textContent = `${latestRelease.name} · ${latestRelease.codename}`;
  }

  if (releaseCountBadge) {
    const count = releases.length;
    releaseCountBadge.textContent = `${count} ${count === 1 ? "Release" : "Releases"}`;
  }

  const targetMeta = {
    latest: {
      badge: "Recommended Build",
      titlePrefix: "Direct APK Installer",
      extraNote:
        "Includes Hey Jarvis voice wake, offline speech-to-text transcript, and local chat storage."
    },
    nonflagship: {
      badge: "Lightweight Footprint",
      titlePrefix: "Non-Flagship Optimized APK",
      extraNote:
        "Tuned for smooth performance on budget and mid-range Android phones (2GB–4GB RAM) without overheating or lag."
    },
    offline: {
      badge: "Privacy-First Core",
      titlePrefix: "Offline Transcript & Storage Build",
      extraNote:
        "Speech transcription and chat history run and stay locally on your device — no database or cloud account needed."
    },
    archive: {
      badge: "Version Archive",
      titlePrefix: "All AG Assistant Releases",
      extraNote:
        "Browse every version below. To add a new APK, drop the file in apks/ and add an entry in index.html."
    }
  };

  function renderDetailPanel(targetKey) {
    if (!kaliDetailPanel) return;

    if (!latestRelease) {
      kaliDetailPanel.innerHTML = `<p class="detail-summary">No APK releases found in <code>index.html</code> yet.</p>`;
      return;
    }

    const meta = targetMeta[targetKey] || targetMeta.latest;
    const apkHref = `apks/${encodeURIComponent(latestRelease.file)}`;
    const featuresHtml = (latestRelease.features || [])
      .map(
        (feat) => `
          <div class="detail-feature-item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span>${escapeHtml(feat)}</span>
          </div>
        `
      )
      .join("");

    kaliDetailPanel.innerHTML = `
      <div class="detail-top">
        <div class="detail-title-group">
          <div class="detail-badges">
            <span class="status-tag status-live">${escapeHtml(meta.badge)}</span>
            <span class="codename-badge">Codename: ${escapeHtml(latestRelease.codename)}</span>
            <span class="release-filename">${escapeHtml(latestRelease.size || "APK")}</span>
          </div>
          <h3>${escapeHtml(latestRelease.name)} — ${escapeHtml(meta.titlePrefix)}</h3>
          <p class="detail-summary">${escapeHtml(latestRelease.summary || "")} ${escapeHtml(meta.extraNote)}</p>
        </div>
        <div class="detail-cta">
          <a class="btn btn-primary btn-lg" href="${apkHref}" download="${escapeHtml(latestRelease.file)}">
            <svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Download ${escapeHtml(latestRelease.version)} (${escapeHtml(latestRelease.codename)})
          </a>
        </div>
      </div>
      <div class="detail-features">
        ${featuresHtml}
      </div>
    `;
  }

  function renderAllReleases() {
    if (!releasesList) return;

    if (releases.length === 0) {
      releasesList.innerHTML = `<p class="detail-summary">No releases listed yet.</p>`;
      return;
    }

    releasesList.innerHTML = releases
      .map((rel) => {
        const apkHref = `apks/${encodeURIComponent(rel.file)}`;
        const featureTags = (rel.features || [])
          .map((f) => `<span class="release-tag">${escapeHtml(f)}</span>`)
          .join("");

        return `
          <article class="release-card">
            <div class="release-info">
              <div class="release-title-row">
                <h4>${escapeHtml(rel.name)}</h4>
                <span class="codename-badge">${escapeHtml(rel.codename)}</span>
                <span class="status-tag status-live">${escapeHtml(rel.status || "Release")}</span>
              </div>
              <div class="release-meta">
                Released: ${escapeHtml(rel.date || "TBA")} · ${escapeHtml(rel.size || "APK")}
              </div>
              <p class="detail-summary" style="margin-bottom: 0.75rem;">${escapeHtml(rel.summary || "")}</p>
              <div class="release-tags">${featureTags}</div>
            </div>
            <div class="release-actions">
              <a class="btn btn-primary btn-sm" href="${apkHref}" download="${escapeHtml(rel.file)}">
                <svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                Download APK
              </a>
              <span class="release-filename">apks/${escapeHtml(rel.file)}</span>
            </div>
          </article>
        `;
      })
      .join("");
  }

  kaliCards.forEach((card) => {
    card.addEventListener("click", () => {
      const target = card.dataset.target || "latest";
      kaliCards.forEach((c) => {
        const isActive = c === card;
        c.classList.toggle("active", isActive);
        c.setAttribute("aria-selected", String(isActive));
      });
      renderDetailPanel(target);

      if (target === "archive") {
        const archiveEl = document.getElementById("allReleasesSection");
        if (archiveEl) {
          archiveEl.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
    });
  });

  renderDetailPanel("latest");
  renderAllReleases();

  // =========================================================================
  // CONTACT US INTERACTIONS (No database required)
  // =========================================================================
  const copyEmailBtn = document.getElementById("copyEmailBtn");
  const contactEmailText = document.getElementById("contactEmailText");
  const contactForm = document.getElementById("contactForm");
  const formStatus = document.getElementById("formStatus");

  if (copyEmailBtn && contactEmailText) {
    copyEmailBtn.addEventListener("click", async () => {
      const email = contactEmailText.textContent.trim();
      try {
        await navigator.clipboard.writeText(email);
        copyEmailBtn.textContent = "Copied!";
        setTimeout(() => {
          copyEmailBtn.textContent = "Copy";
        }, 1800);
      } catch {
        copyEmailBtn.textContent = email;
      }
    });
  }

  if (contactForm && formStatus) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("senderName").value.trim();
      const email = document.getElementById("senderEmail").value.trim();
      const device = document.getElementById("senderDevice").value.trim();
      const message = document.getElementById("senderMessage").value.trim();
      const recipient = contactEmailText ? contactEmailText.textContent.trim() : "contact@agassistant.app";

      const subject = encodeURIComponent(`[AG Assistant Feedback] from ${name}`);
      const bodyLines = [
        `Name: ${name}`,
        `Email: ${email}`,
        device ? `Device: ${device}` : null,
        "",
        message
      ]
        .filter(Boolean)
        .join("\n");

      window.location.href = `mailto:${recipient}?subject=${subject}&body=${encodeURIComponent(bodyLines)}`;
      formStatus.textContent = "Opening your email app with your message ready to send!";
      contactForm.reset();
    });
  }
})();
