(() => {
  "use strict";

  const tabPanels = document.querySelectorAll(".tab-panel");
  const tabTriggers = document.querySelectorAll("[data-tab]");
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const mobileDrawer = document.getElementById("mobileDrawer");
  const themeToggleBtn = document.getElementById("themeToggleBtn");

  // =========================================================================
  // APPLE LIGHT / DARK THEME TOGGLE
  // =========================================================================
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    if (themeToggleBtn) {
      themeToggleBtn.setAttribute(
        "aria-label",
        theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"
      );
    }
  }

  const savedTheme = localStorage.getItem("ag-theme");
  applyTheme(savedTheme || "light");

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme") || "light";
      const next = current === "dark" ? "light" : "dark";
      applyTheme(next);
      localStorage.setItem("ag-theme", next);
    });
  }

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
    if (typeof observeRevealElements === "function") {
      observeRevealElements(targetPanel);
    }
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
  if (["home", "download", "versions", "contact"].includes(initialHash)) {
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
      if (!Array.isArray(parsed)) return [];
      return parsed.map((rel, index) => {
        const version = rel.version || `V${parsed.length - index}`;
        const codename = rel.codename || "";
        const name = rel.name || `AG-Assistant-${version}`;
        const file = rel.file || `${name}${codename ? `-${codename}` : ""}.apk`;
        return {
          ...rel,
          version,
          codename,
          name,
          file,
          url: rel.url || "https://github.com",
          date: rel.date || "TBA",
          size: rel.size || "300 MB · Android 8.0+",
          status: rel.status || (index === 0 ? "Latest" : "Older"),
          summary:
            rel.summary ||
            `AG Assistant ${version}${codename ? ` (${codename})` : ""} release.`,
          features: Array.isArray(rel.features) ? rel.features : []
        };
      });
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
  const olderVersionsList = document.getElementById("olderVersionsList");
  const versionsCountHint = document.getElementById("versionsCountHint");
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
    const apkHref = latestRelease.url
      ? escapeHtml(latestRelease.url)
      : `apks/${encodeURIComponent(latestRelease.file)}`;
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
          <a href="${apkHref}" download class="download-btn">
            Download App (300 MB)
          </a>
        </div>
      </div>
      <div class="detail-features">
        ${featuresHtml}
      </div>
    `;
  }

  function buildReleaseCard(rel, index) {
    const apkHref = rel.url
      ? escapeHtml(rel.url)
      : `apks/${encodeURIComponent(rel.file)}`;
    const sourceLabel = rel.url
      ? escapeHtml(rel.url)
      : `apks/${escapeHtml(rel.file)}`;
    const featureTags = (rel.features || [])
      .map((f) => `<span class="release-tag">${escapeHtml(f)}</span>`)
      .join("");
    const codenameHtml = rel.codename
      ? `<span class="codename-badge">${escapeHtml(rel.codename)}</span>`
      : "";
    const statusClass = index === 0 ? "status-live" : "status-older";
    const changelogHtml = rel.changelog
      ? `<p class="release-changelog"><strong>Changelog:</strong> ${escapeHtml(rel.changelog)}</p>`
      : "";
    const shaHtml = rel.sha256
      ? `<div class="release-sha">
           <span>SHA-256: ${escapeHtml(rel.sha256)}</span>
           <button class="copy-btn sha-copy-btn" type="button" data-sha="${escapeHtml(rel.sha256)}">Copy</button>
         </div>`
      : "";

    return `
      <article class="release-card">
        <div class="release-info">
          <div class="release-title-row">
            <h4>${escapeHtml(rel.name)}</h4>
            ${codenameHtml}
            <span class="status-tag ${statusClass}">${escapeHtml(rel.status)}</span>
          </div>
          <div class="release-meta">
            Released: ${escapeHtml(rel.date)} · ${escapeHtml(rel.size)}
          </div>
          <p class="detail-summary" style="margin-bottom: 0.75rem;">${escapeHtml(rel.summary)}</p>
          ${changelogHtml}
          ${featureTags ? `<div class="release-tags">${featureTags}</div>` : ""}
          ${shaHtml}
        </div>
        <div class="release-actions">
          <a href="${apkHref}" download class="download-btn">
            Download App (300 MB)
          </a>
          <span class="release-filename">${sourceLabel}</span>
        </div>
      </article>
    `;
  }

  const versionSearch = document.getElementById("versionSearch");
  const filterPills = document.querySelectorAll(".filter-pill");
  let activeVersionFilter = "all";

  function renderOlderVersions() {
    if (!olderVersionsList) return;
    const query = (versionSearch ? versionSearch.value : "").trim().toLowerCase();

    const filtered = releases
      .map((rel, index) => ({ rel, index }))
      .filter(({ rel, index }) => {
        if (activeVersionFilter === "latest" && index !== 0) return false;
        if (activeVersionFilter === "older" && index === 0) return false;
        if (!query) return true;
        const haystack = [
          rel.name,
          rel.version,
          rel.codename,
          rel.summary,
          rel.changelog || "",
          ...(rel.features || [])
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(query);
      });

    olderVersionsList.innerHTML = filtered.length
      ? filtered.map(({ rel, index }) => buildReleaseCard(rel, index)).join("")
      : `<p class="detail-summary">No matching versions found.</p>`;

    if (versionsCountHint) {
      const total = releases.length;
      const olderCount = Math.max(0, total - 1);
      versionsCountHint.textContent =
        filtered.length === total
          ? `${total} ${total === 1 ? "release" : "releases"} · ${olderCount} older`
          : `Showing ${filtered.length} of ${total} ${total === 1 ? "release" : "releases"}`;
    }

    if (typeof observeRevealElements === "function") {
      observeRevealElements(olderVersionsList);
    }
  }

  function renderAllReleases() {
    const emptyHtml = `<p class="detail-summary">No releases listed yet.</p>`;
    const cardsHtml = releases.length
      ? releases.map((rel, index) => buildReleaseCard(rel, index)).join("")
      : emptyHtml;

    if (releasesList) {
      releasesList.innerHTML = cardsHtml;
    }

    renderOlderVersions();
  }

  if (versionSearch) {
    versionSearch.addEventListener("input", renderOlderVersions);
  }

  filterPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      activeVersionFilter = pill.dataset.filter || "all";
      filterPills.forEach((p) => p.classList.toggle("active", p === pill));
      renderOlderVersions();
    });
  });

  document.addEventListener("click", async (e) => {
    const btn = e.target.closest(".sha-copy-btn");
    if (!btn) return;
    const sha = btn.dataset.sha || "";
    try {
      await navigator.clipboard.writeText(sha);
      btn.textContent = "Copied!";
      setTimeout(() => {
        btn.textContent = "Copy";
      }, 1800);
    } catch {
      btn.textContent = "Error";
    }
  });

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
  // SCROLL REVEAL ANIMATIONS
  // =========================================================================
  const revealSelector = [
    ".hero-copy",
    ".hero-visual",
    ".section-header",
    ".feature-card",
    ".cta-banner",
    ".kali-card",
    ".kali-detail-panel",
    ".release-card",
    ".step-box",
    ".contact-info-card",
    ".contact-form-card"
  ].join(", ");

  const revealObserver =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                entry.target.classList.add("visible");
                revealObserver.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
        )
      : null;

  function observeRevealElements(scope = document) {
    const elements = scope.querySelectorAll(revealSelector);
    elements.forEach((el, idx) => {
      if (!el.classList.contains("reveal")) {
        el.classList.add("reveal");
        el.style.transitionDelay = `${(idx % 4) * 55}ms`;
      }
      if (revealObserver) {
        revealObserver.observe(el);
      } else {
        el.classList.add("visible");
      }
    });
  }

  observeRevealElements(document);

  // =========================================================================
  // CONTINUOUS SCROLL ANIMATIONS (Progress Bar + Hero Parallax)
  // =========================================================================
  const scrollProgress = document.getElementById("scrollProgress");
  const phoneMockup = document.querySelector(".phone-mockup");
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let scrollTicking = false;

  function updateScrollAnimations() {
    scrollTicking = false;
    const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight
    );
    const progress = Math.min(1, Math.max(0, scrollTop / maxScroll));

    if (scrollProgress) {
      scrollProgress.style.transform = `scaleX(${progress})`;
    }

    if (phoneMockup && !prefersReducedMotion) {
      const clamped = Math.min(scrollTop, 500);
      const translateY = clamped * 0.08;
      const scale = 1 - clamped * 0.00012;
      phoneMockup.style.transform = `translateY(${translateY.toFixed(1)}px) scale(${scale.toFixed(4)})`;
    }
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!scrollTicking) {
        scrollTicking = true;
        window.requestAnimationFrame(updateScrollAnimations);
      }
    },
    { passive: true }
  );
  updateScrollAnimations();

  // =========================================================================
  // CONTACT US INTERACTIONS (Sends directly to agstudios.com@gmail.com)
  // =========================================================================
  const copyEmailBtn = document.getElementById("copyEmailBtn");
  const contactEmailText = document.getElementById("contactEmailText");
  const copyPhoneBtn = document.getElementById("copyPhoneBtn");
  const contactPhoneText = document.getElementById("contactPhoneText");
  const contactForm = document.getElementById("contactForm");
  const formStatus = document.getElementById("formStatus");

  function setupCopyButton(btn, textEl) {
    if (!btn || !textEl) return;
    btn.addEventListener("click", async () => {
      const value = textEl.textContent.trim();
      try {
        await navigator.clipboard.writeText(value);
        btn.textContent = "Copied!";
        setTimeout(() => {
          btn.textContent = "Copy";
        }, 1800);
      } catch {
        btn.textContent = value;
      }
    });
  }

  setupCopyButton(copyEmailBtn, contactEmailText);
  setupCopyButton(copyPhoneBtn, contactPhoneText);

  if (contactForm && formStatus) {
    contactForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("senderName").value.trim();
      const email = document.getElementById("senderEmail").value.trim();
      const device = document.getElementById("senderDevice").value.trim();
      const message = document.getElementById("senderMessage").value.trim();
      const recipient = contactEmailText
        ? contactEmailText.textContent.trim()
        : "agstudios.com@gmail.com";
      const submitBtn = contactForm.querySelector('button[type="submit"]');

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending...";
      }
      formStatus.textContent = "";

      try {
        const res = await fetch(`https://formsubmit.co/ajax/${recipient}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json"
          },
          body: JSON.stringify({
            name,
            email,
            device: device || "Not specified",
            message,
            _subject: `[AG Assistant Feedback] from ${name}`,
            _captcha: "false"
          })
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.success === "false" || data.success === false) {
          throw new Error(data.message || `HTTP ${res.status}`);
        }

        formStatus.textContent = `Message sent directly to ${recipient}!`;
        contactForm.reset();
      } catch {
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
        formStatus.textContent = "Could not send directly (offline or local file). Opening your email app instead!";
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = "Send Message";
        }
      }
    });
  }
})();
