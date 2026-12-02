(() => {
  const STORAGE_KEY = "limit_follower_accounts_v1";
  const LAST_USER_KEY = "limit_follower_last_user_v1";
  const USERS = ["CGT", "KMN"];
  const MS_PER_SECOND = 1000;
  const MS_PER_MINUTE = 60 * MS_PER_SECOND;
  const MS_PER_HOUR = 60 * MS_PER_MINUTE;
  const MS_PER_DAY = 24 * MS_PER_HOUR;

  const FIVE_HOUR_CYCLE_MS = 5 * MS_PER_HOUR;
  const WEEKLY_CYCLE_MS = 7 * MS_PER_DAY;

  const ACCOUNT_NAMES = [
    "kalalenachar",
    "samshodhanamandiram",
    "charantamarapu",
    "prajnatech",
    "tamarapuenterprises",
    "kruthi",
    "tvgurukulam"
  ];

  const SAMPLE_PRESETS = [
    { fiveHourLeft: 92, fiveHourStr: "4h 15m", weeklyLeft: 78, weeklyStr: "5d 18h" },
    { fiveHourLeft: 64, fiveHourStr: "2h 40m", weeklyLeft: 85, weeklyStr: "6d 10h" },
    { fiveHourLeft: 100, fiveHourStr: "4h 55m", weeklyLeft: 42, weeklyStr: "2d 6h" },
    { fiveHourLeft: 35, fiveHourStr: "1h 10m", weeklyLeft: 55, weeklyStr: "4d 12h" },
    { fiveHourLeft: 80, fiveHourStr: "3h 20m", weeklyLeft: 65, weeklyStr: "3d 14h" },
    { fiveHourLeft: 50, fiveHourStr: "1h 50m", weeklyLeft: 90, weeklyStr: "6d 4h" },
    { fiveHourLeft: 0, fiveHourStr: "0h 45m", weeklyLeft: 70, weeklyStr: "6d 23h" }
  ];

  const PENCIL_ICON_SVG = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 20h9"></path>
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"></path>
    </svg>
  `;

  const SORT_NONE_SVG = `
    <svg viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M3.5 4.5 6 2l2.5 2.5"></path>
      <path d="M3.5 7.5 6 10l2.5-2.5"></path>
    </svg>
  `;

  const SORT_ASC_SVG = `
    <svg viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M3 7.5 6 4.5l3 3"></path>
    </svg>
  `;

  const SORT_DESC_SVG = `
    <svg viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M3 4.5 6 7.5l3-3"></path>
    </svg>
  `;

  const DEFAULT_SORT_DIR = {
    rank: "asc",
    name: "asc",
    priorityScore: "desc",
    burnRate: "desc",
    fiveHour: "asc",
    weekly: "asc"
  };

  const rankingTbody = document.getElementById("ranking-tbody");
  const syncStatusEl = document.getElementById("sync-status");
  const sortableHeaders = Array.from(document.querySelectorAll(".ranking-table th[data-sort-key]"));
  const sortButtons = Array.from(document.querySelectorAll(".sort-btn[data-sort-key]"));

  const editModal = document.getElementById("edit-modal");
  const editForm = document.getElementById("edit-form");
  const modalTitle = document.getElementById("modal-title");
  const modalCloseBtn = document.getElementById("modal-close-btn");
  const modalCancelBtn = document.getElementById("modal-cancel-btn");

  const editFivePctInput = document.getElementById("edit-five-pct");
  const editFiveResetInput = document.getElementById("edit-five-reset");
  const editFiveHint = document.getElementById("edit-five-hint");
  const editWeeklyPctInput = document.getElementById("edit-weekly-pct");
  const editWeeklyResetInput = document.getElementById("edit-weekly-reset");
  const editWeeklyHint = document.getElementById("edit-weekly-hint");

  const useNowModal = document.getElementById("use-now-modal");
  const useNowForm = document.getElementById("use-now-form");
  const useNowTitle = document.getElementById("use-now-title");
  const useNowCloseBtn = document.getElementById("use-now-close-btn");
  const useNowCancelBtn = document.getElementById("use-now-cancel-btn");
  const userToggleBtns = Array.from(document.querySelectorAll(".user-toggle-btn"));

  let activeEditId = null;
  let activeUseNowId = null;
  let selectedUser = USERS.includes(localStorage.getItem(LAST_USER_KEY))
    ? localStorage.getItem(LAST_USER_KEY)
    : "CGT";
  let fiveHourTimerDirty = false;
  let weeklyTimerDirty = false;
  let sortKey = "priorityScore";
  let sortDir = "desc";

  /**
   * Parse human-friendly duration strings such as:
   * "4h 30m", "6d 23h", "4h 30m 15s", "90m", "2d", "0"
   * Returns milliseconds, or null if invalid.
   */
  function parseDurationToMs(raw) {
    const trimmed = String(raw ?? "").trim().toLowerCase();
    if (!trimmed) return null;
    if (trimmed === "0") return 0;

    const tokenRegex = /(\d+(?:\.\d+)?)\s*(d|h|m|s)/g;
    let totalMs = 0;
    let matchedLength = 0;
    let match;

    while ((match = tokenRegex.exec(trimmed)) !== null) {
      const value = Number(match[1]);
      const unit = match[2];
      if (!Number.isFinite(value) || value < 0) return null;

      if (unit === "d") totalMs += value * MS_PER_DAY;
      else if (unit === "h") totalMs += value * MS_PER_HOUR;
      else if (unit === "m") totalMs += value * MS_PER_MINUTE;
      else if (unit === "s") totalMs += value * MS_PER_SECOND;

      matchedLength += match[0].length;
    }

    const leftover = trimmed.replace(tokenRegex, "").trim();
    if (matchedLength === 0 || leftover.length > 0) {
      return null;
    }

    return Math.round(totalMs);
  }

  function clampPct(value) {
    const num = Number(value);
    if (!Number.isFinite(num)) return 0;
    return Math.min(100, Math.max(0, num));
  }

  function formatCountdown(ms, includeDays = false) {
    if (ms <= 0) {
      return includeDays ? "0d 00h 00m" : "0h 00m";
    }

    const totalMinutes = Math.ceil(ms / MS_PER_MINUTE);
    const days = Math.floor(totalMinutes / (24 * 60));
    const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
    const minutes = totalMinutes % 60;

    const pad = (n) => String(n).padStart(2, "0");

    if (includeDays || days > 0) {
      return `${days}d ${pad(hours)}h ${pad(minutes)}m`;
    }
    return `${hours}h ${pad(minutes)}m`;
  }

  function formatInputPreview(ms, includeDays = false) {
    if (ms <= 0) return includeDays ? "0d 0h" : "0h 0m";
    if (includeDays) {
      const totalHours = Math.ceil(ms / MS_PER_HOUR);
      const days = Math.floor(totalHours / 24);
      const hours = totalHours % 24;
      return `${days}d ${hours}h`;
    }
    const totalMinutes = Math.ceil(ms / MS_PER_MINUTE);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours}h ${minutes}m`;
  }

  function buildDefaultAccounts() {
    const now = Date.now();
    return ACCOUNT_NAMES.map((name, idx) => {
      const preset = SAMPLE_PRESETS[idx];
      return {
        id: idx + 1,
        name,
        fiveHourLeft: preset.fiveHourLeft,
        fiveHourResetAt: now + (parseDurationToMs(preset.fiveHourStr) ?? 0),
        weeklyLeft: preset.weeklyLeft,
        weeklyResetAt: now + (parseDurationToMs(preset.weeklyStr) ?? 0),
        inUseBy: null
      };
    });
  }

  function normalizeAccounts(parsed) {
    if (!Array.isArray(parsed) || parsed.length !== ACCOUNT_NAMES.length) {
      return null;
    }
    return ACCOUNT_NAMES.map((name, idx) => {
      const item = parsed[idx] || {};
      const inUseBy = USERS.includes(item.inUseBy) ? item.inUseBy : null;
      return {
        id: idx + 1,
        name,
        fiveHourLeft: clampPct(item.fiveHourLeft),
        fiveHourResetAt: Number.isFinite(Number(item.fiveHourResetAt)) ? Number(item.fiveHourResetAt) : Date.now(),
        weeklyLeft: clampPct(item.weeklyLeft),
        weeklyResetAt: Number.isFinite(Number(item.weeklyResetAt)) ? Number(item.weeklyResetAt) : Date.now(),
        inUseBy
      };
    });
  }

  function loadLocalAccounts() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const defaults = buildDefaultAccounts();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(defaults));
        return defaults;
      }
      const normalized = normalizeAccounts(JSON.parse(raw));
      if (!normalized) {
        throw new Error("Invalid saved accounts");
      }
      return normalized;
    } catch {
      const defaults = buildDefaultAccounts();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(defaults));
      return defaults;
    }
  }

  let dbRef = null;

  function setSyncBadge(text, stateClass) {
    if (!syncStatusEl) return;
    syncStatusEl.textContent = text;
    syncStatusEl.className = `sync-badge ${stateClass}`;
  }

  function saveAccounts(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    if (dbRef) {
      dbRef.set(data).catch((err) => {
        console.error("Firebase write failed:", err);
        setSyncBadge("Sync Error", "sync-error");
      });
    }
  }

  function saveAccount(acc) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
    if (dbRef) {
      dbRef.child(String(acc.id - 1)).set(acc).catch((err) => {
        console.error("Firebase account write failed:", err);
        setSyncBadge("Sync Error", "sync-error");
      });
    }
  }

  let accounts = loadLocalAccounts();

  function initFirebaseSync() {
    const cfg = window.FIREBASE_CONFIG;
    if (!cfg || !cfg.databaseURL || typeof window.firebase === "undefined") {
      setSyncBadge("Local Only", "sync-local");
      return;
    }

    try {
      setSyncBadge("Connecting...", "sync-local");
      if (!firebase.apps.length) {
        firebase.initializeApp(cfg);
      }
      const db = firebase.database();
      dbRef = db.ref("limit_follower/accounts");

      dbRef.on(
        "value",
        (snapshot) => {
          const val = snapshot.val();
          if (val === null) {
            dbRef.set(accounts).catch((err) => console.error("Firebase seed failed:", err));
          } else {
            const normalized = normalizeAccounts(val);
            if (normalized) {
              accounts = normalized;
              localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
              renderRankingTable();
            }
          }
          setSyncBadge("Cloud Synced", "sync-online");
        },
        (err) => {
          console.error("Firebase read failed:", err);
          setSyncBadge("Sync Error", "sync-error");
        }
      );
    } catch (err) {
      console.error("Firebase init failed:", err);
      setSyncBadge("Sync Error", "sync-error");
    }
  }

  function computeMetrics(account, now) {
    const isInUse = Boolean(account.inUseBy);
    const fiveHourReady = account.fiveHourResetAt <= now;
    const weeklyReady = account.weeklyResetAt <= now;

    const fiveHourRemainingMs = fiveHourReady ? 0 : account.fiveHourResetAt - now;
    const weeklyRemainingMs = weeklyReady ? 0 : account.weeklyResetAt - now;

    // A full, ready weekly tank represents a fresh 7-day window waiting to start
    const daysLeft = weeklyReady ? 7 : weeklyRemainingMs / MS_PER_DAY;

    let burnRate = 0;
    let priorityScore = 0;

    if (daysLeft > 0 && account.weeklyLeft > 0) {
      burnRate = account.weeklyLeft / daysLeft;
      if (account.fiveHourLeft > 0) {
        priorityScore = burnRate * (account.fiveHourLeft / 100);
      }
    }

    return {
      ...account,
      isInUse,
      fiveHourReady,
      weeklyReady,
      fiveHourRemainingMs,
      weeklyRemainingMs,
      daysLeft,
      burnRate,
      priorityScore
    };
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function processAutoResets(now) {
    let changed = false;

    accounts.forEach((acc) => {
      if (acc.fiveHourResetAt > 0 && acc.fiveHourResetAt <= now) {
        acc.fiveHourResetAt = 0;
        if (acc.fiveHourLeft !== 100) {
          acc.fiveHourLeft = 100;
        }
        changed = true;
      }

      if (acc.weeklyResetAt > 0 && acc.weeklyResetAt <= now) {
        acc.weeklyResetAt = 0;
        if (acc.weeklyLeft !== 100) {
          acc.weeklyLeft = 100;
        }
        changed = true;
      }
    });

    if (changed) {
      saveAccounts(accounts);
    }
  }

  function compareAccountsForSort(a, b, key, dir) {
    const factor = dir === "asc" ? 1 : -1;
    let diff = 0;

    switch (key) {
      case "rank":
        diff = a.priorityRank - b.priorityRank;
        break;
      case "name":
        diff = (a.name || "").localeCompare(b.name || "", undefined, { sensitivity: "base" });
        break;
      case "priorityScore":
        diff = a.priorityScore - b.priorityScore;
        break;
      case "burnRate":
        diff = a.burnRate - b.burnRate;
        break;
      case "fiveHour":
        diff = a.fiveHourRemainingMs - b.fiveHourRemainingMs;
        break;
      case "weekly":
        diff = a.weeklyRemainingMs - b.weeklyRemainingMs;
        break;
      default:
        diff = a.priorityRank - b.priorityRank;
        break;
    }

    if (diff !== 0) return diff * factor;
    return a.priorityRank - b.priorityRank;
  }

  function updateSortHeaderUI() {
    sortableHeaders.forEach((th) => {
      const key = th.dataset.sortKey;
      const iconEl = th.querySelector(".sort-icon");
      if (key === sortKey) {
        th.setAttribute("aria-sort", sortDir === "asc" ? "ascending" : "descending");
        if (iconEl) iconEl.innerHTML = sortDir === "asc" ? SORT_ASC_SVG : SORT_DESC_SVG;
      } else {
        th.setAttribute("aria-sort", "none");
        if (iconEl) iconEl.innerHTML = SORT_NONE_SVG;
      }
    });
  }

  function renderRankingTable() {
    const now = Date.now();
    processAutoResets(now);
    const ranked = accounts
      .map((acc) => computeMetrics(acc, now))
      .sort((a, b) => {
        if (b.priorityScore !== a.priorityScore) return b.priorityScore - a.priorityScore;
        if (b.weeklyLeft !== a.weeklyLeft) return b.weeklyLeft - a.weeklyLeft;
        if (b.fiveHourLeft !== a.fiveHourLeft) return b.fiveHourLeft - a.fiveHourLeft;
        return a.id - b.id;
      })
      .map((acc, index) => ({ ...acc, priorityRank: index + 1 }));

    const sortedRows = [...ranked].sort((a, b) => compareAccountsForSort(a, b, sortKey, sortDir));

    rankingTbody.innerHTML = sortedRows
      .map((acc) => {
        const rank = acc.priorityRank;
        const isTop = rank === 1 && acc.priorityScore > 0 && !acc.isInUse;
        const isZero = acc.priorityScore <= 0 && !acc.isInUse;
        const rowClass = acc.isInUse
          ? "row-in-use"
          : isTop
            ? "rank-top"
            : isZero
              ? "rank-zero"
              : "";

        const fiveHourText = acc.fiveHourReady
          ? "Ready"
          : formatCountdown(acc.fiveHourRemainingMs, false);
        const weeklyText = acc.weeklyReady
          ? "Ready"
          : formatCountdown(acc.weeklyRemainingMs, true);

        const safeName = escapeHtml(acc.name || `Account ${acc.id}`);
        const fiveClass = acc.fiveHourReady ? "countdown-ready" : "";
        const weeklyClass = acc.weeklyReady ? "countdown-ready" : "";

        return `
          <tr class="${rowClass}">
            <td><span class="rank-badge">#${rank}</span></td>
            <td>
              <div class="account-cell">
                <span class="account-name-text">${safeName}</span>
                ${acc.isInUse ? `<span class="in-use-tag">In Use · ${escapeHtml(acc.inUseBy)}</span>` : ""}
                ${isTop ? '<span class="use-now-tag">Use Next</span>' : ""}
              </div>
            </td>
            <td class="num-col"><span class="score-value">${acc.priorityScore.toFixed(2)}</span></td>
            <td class="num-col"><span class="burn-value">${acc.burnRate.toFixed(2)}%/d</span></td>
            <td class="countdown-cell ${fiveClass}">
              ${fiveHourText}<span class="sub-pct">(${acc.fiveHourLeft}%)</span>
            </td>
            <td class="countdown-cell ${weeklyClass}">
              ${weeklyText}<span class="sub-pct">(${acc.weeklyLeft}%)</span>
            </td>
            <td class="action-col">
              <div class="action-group">
                ${
                  acc.isInUse
                    ? `<button type="button" class="btn-release" data-release-id="${acc.id}" title="Stop using ${safeName}">Done</button>`
                    : `<button type="button" class="btn-use-now" data-use-id="${acc.id}" title="Mark ${safeName} as in use">Use Now</button>`
                }
                <button
                  type="button"
                  class="edit-btn"
                  data-account-id="${acc.id}"
                  title="Edit ${safeName}"
                  aria-label="Edit ${safeName}"
                >
                  ${PENCIL_ICON_SVG}
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function clearDurationErrors() {
    editFiveResetInput.classList.remove("input-error");
    editFiveHint.textContent = "";
    editWeeklyResetInput.classList.remove("input-error");
    editWeeklyHint.textContent = "";
  }

  function openEditModal(accountId) {
    const acc = accounts.find((a) => a.id === accountId);
    if (!acc) return;

    activeEditId = acc.id;
    fiveHourTimerDirty = false;
    weeklyTimerDirty = false;

    const now = Date.now();
    const fiveMs = Math.max(0, acc.fiveHourResetAt - now);
    const weeklyMs = Math.max(0, acc.weeklyResetAt - now);

    modalTitle.textContent = `Update ${acc.name}`;
    editFivePctInput.value = String(acc.fiveHourLeft);
    editFiveResetInput.value = fiveMs <= 0 ? "5h 0m" : formatInputPreview(fiveMs, false);
    editWeeklyPctInput.value = String(acc.weeklyLeft);
    editWeeklyResetInput.value = weeklyMs <= 0 ? "7d 0h" : formatInputPreview(weeklyMs, true);

    clearDurationErrors();
    editModal.classList.remove("hidden");
    editWeeklyPctInput.focus();
    editWeeklyPctInput.select();
  }

  function closeEditModal() {
    activeEditId = null;
    editModal.classList.add("hidden");
    clearDurationErrors();
  }

  function validateDurationField(inputEl, hintEl, exampleText) {
    const parsed = parseDurationToMs(inputEl.value);
    if (parsed === null) {
      inputEl.classList.add("input-error");
      hintEl.textContent = `Use format like "${exampleText}"`;
      return null;
    }
    inputEl.classList.remove("input-error");
    hintEl.textContent = "";
    return parsed;
  }

  function updateUserToggleUI() {
    userToggleBtns.forEach((btn) => {
      const isSelected = btn.dataset.user === selectedUser;
      btn.classList.toggle("active", isSelected);
      btn.setAttribute("aria-pressed", String(isSelected));
    });
  }

  function openUseNowModal(accountId) {
    const acc = accounts.find((a) => a.id === accountId);
    if (!acc) return;
    activeUseNowId = acc.id;
    useNowTitle.textContent = `Use ${acc.name} Now`;
    updateUserToggleUI();
    useNowModal.classList.remove("hidden");
  }

  function closeUseNowModal() {
    activeUseNowId = null;
    useNowModal.classList.add("hidden");
  }

  function releaseAccount(accountId) {
    const acc = accounts.find((a) => a.id === accountId);
    if (!acc || !acc.inUseBy) return;
    acc.inUseBy = null;
    saveAccount(acc);
    renderRankingTable();
    openEditModal(accountId);
  }

  rankingTbody.addEventListener("click", (event) => {
    const editBtn = event.target.closest(".edit-btn");
    if (editBtn) {
      const id = Number(editBtn.dataset.accountId);
      if (Number.isFinite(id)) openEditModal(id);
      return;
    }

    const useBtn = event.target.closest(".btn-use-now");
    if (useBtn) {
      const id = Number(useBtn.dataset.useId);
      if (Number.isFinite(id)) openUseNowModal(id);
      return;
    }

    const releaseBtn = event.target.closest(".btn-release");
    if (releaseBtn) {
      const id = Number(releaseBtn.dataset.releaseId);
      if (Number.isFinite(id)) releaseAccount(id);
    }
  });

  userToggleBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const user = btn.dataset.user;
      if (!USERS.includes(user)) return;
      selectedUser = user;
      localStorage.setItem(LAST_USER_KEY, selectedUser);
      updateUserToggleUI();
    });
  });

  useNowForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (activeUseNowId === null) return;
    const acc = accounts.find((a) => a.id === activeUseNowId);
    if (!acc) return;

    acc.inUseBy = selectedUser;
    saveAccount(acc);
    renderRankingTable();
    closeUseNowModal();
  });

  useNowCloseBtn.addEventListener("click", closeUseNowModal);
  useNowCancelBtn.addEventListener("click", closeUseNowModal);
  useNowModal.addEventListener("click", (event) => {
    if (event.target === useNowModal) closeUseNowModal();
  });

  editFiveResetInput.addEventListener("input", () => {
    fiveHourTimerDirty = true;
    validateDurationField(editFiveResetInput, editFiveHint, "4h 30m");
  });

  editWeeklyResetInput.addEventListener("input", () => {
    weeklyTimerDirty = true;
    validateDurationField(editWeeklyResetInput, editWeeklyHint, "6d 23h");
  });

  editForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (activeEditId === null) return;

    const acc = accounts.find((a) => a.id === activeEditId);
    if (!acc) return;

    const fiveHourMs = fiveHourTimerDirty
      ? validateDurationField(editFiveResetInput, editFiveHint, "4h 30m")
      : null;
    if (fiveHourTimerDirty && fiveHourMs === null) {
      editFiveResetInput.focus();
      return;
    }

    const weeklyMs = weeklyTimerDirty
      ? validateDurationField(editWeeklyResetInput, editWeeklyHint, "6d 23h")
      : null;
    if (weeklyTimerDirty && weeklyMs === null) {
      editWeeklyResetInput.focus();
      return;
    }

    const now = Date.now();
    const newFiveLeft = clampPct(editFivePctInput.value);
    const newWeeklyLeft = clampPct(editWeeklyPctInput.value);

    const wasFiveReady = acc.fiveHourResetAt <= now;
    const wasWeeklyReady = acc.weeklyResetAt <= now;

    acc.fiveHourLeft = newFiveLeft;
    acc.weeklyLeft = newWeeklyLeft;

    if (fiveHourTimerDirty && fiveHourMs !== null) {
      acc.fiveHourResetAt = fiveHourMs === 0 ? 0 : now + fiveHourMs;
    } else if (wasFiveReady && newFiveLeft < 100) {
      acc.fiveHourResetAt = now + FIVE_HOUR_CYCLE_MS;
    }

    if (weeklyTimerDirty && weeklyMs !== null) {
      acc.weeklyResetAt = weeklyMs === 0 ? 0 : now + weeklyMs;
    } else if (wasWeeklyReady && newWeeklyLeft < 100) {
      acc.weeklyResetAt = now + WEEKLY_CYCLE_MS;
    }

    saveAccount(acc);
    renderRankingTable();
    closeEditModal();
  });

  modalCloseBtn.addEventListener("click", closeEditModal);
  modalCancelBtn.addEventListener("click", closeEditModal);

  editModal.addEventListener("click", (event) => {
    if (event.target === editModal) {
      closeEditModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (!editModal.classList.contains("hidden")) closeEditModal();
      if (!useNowModal.classList.contains("hidden")) closeUseNowModal();
    }
  });

  sortButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.sortKey;
      if (!key || !(key in DEFAULT_SORT_DIR)) return;
      if (sortKey === key) {
        sortDir = sortDir === "asc" ? "desc" : "asc";
      } else {
        sortKey = key;
        sortDir = DEFAULT_SORT_DIR[key];
      }
      updateSortHeaderUI();
      renderRankingTable();
    });
  });

  initFirebaseSync();
  updateSortHeaderUI();
  renderRankingTable();
  setInterval(renderRankingTable, 10000);
})();
