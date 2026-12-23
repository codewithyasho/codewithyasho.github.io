(function () {
  // Mobile menu toggle
  const menuBtn = document.getElementById("mobile-menu-btn");
  const mobileDrawer = document.getElementById("mobile-drawer");

  if (menuBtn && mobileDrawer) {
    const closeDrawer = () => {
      mobileDrawer.classList.remove("open");
      menuBtn.setAttribute("aria-expanded", "false");
    };

    menuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = mobileDrawer.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(isOpen));
    });

    mobileDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeDrawer);
    });

    document.addEventListener("click", (e) => {
      if (mobileDrawer.classList.contains("open") && !mobileDrawer.contains(e.target) && e.target !== menuBtn) {
        closeDrawer();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeDrawer();
    });
  }

  // Dynamic footer year
  const yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Projects search & category filtering (on projects.html)
  const searchInput = document.getElementById("project-search");
  const filterBtns = document.querySelectorAll(".filter-pill");
  const projectCards = document.querySelectorAll(".project-card");
  const emptyState = document.getElementById("projects-empty");
  const visibleCountEl = document.getElementById("projects-count");

  if (projectCards.length > 0 && filterBtns.length > 0) {
    let activeFilter = "all";
    let searchQuery = "";

    const applyFilters = () => {
      let visibleCount = 0;

      projectCards.forEach((card) => {
        const categories = (card.dataset.category || "").toLowerCase().split(/\s+/);
        const text = (card.textContent || "").toLowerCase();

        const matchesCategory = activeFilter === "all" || categories.includes(activeFilter);
        const matchesSearch = !searchQuery || text.includes(searchQuery);

        if (matchesCategory && matchesSearch) {
          card.classList.remove("hidden-card");
          visibleCount += 1;
        } else {
          card.classList.add("hidden-card");
        }
      });

      if (visibleCountEl) {
        visibleCountEl.textContent = String(visibleCount);
      }
      if (emptyState) {
        emptyState.classList.toggle("visible", visibleCount === 0);
      }
    };

    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        filterBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activeFilter = btn.dataset.filter || "all";
        applyFilters();
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        searchQuery = e.target.value.trim().toLowerCase();
        applyFilters();
      });
    }
  }

  // Copy-to-clipboard buttons (on contact.html)
  const copyButtons = document.querySelectorAll("[data-copy]");
  copyButtons.forEach((btn) => {
    btn.addEventListener("click", async () => {
      const value = btn.getAttribute("data-copy");
      if (!value) return;
      const original = btn.textContent;
      try {
        await navigator.clipboard.writeText(value);
        btn.textContent = "Copied!";
      } catch {
        btn.textContent = "Copy failed";
      }
      setTimeout(() => {
        btn.textContent = original;
      }, 1600);
    });
  });

  // Live GitHub Contributions Heatmap (for @codewithyasho on index.html)
  const ghGrid = document.getElementById("gh-grid");
  const ghMonths = document.getElementById("gh-months");
  const ghTotalBadge = document.getElementById("gh-total-badge");
  const ghHoverInfo = document.getElementById("gh-hover-info");

  if (ghGrid && ghMonths) {
    const GITHUB_USER = "codewithyasho";
    const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    const formatReadableDate = (isoDate) => {
      const [y, m, d] = isoDate.split("-").map(Number);
      const dt = new Date(Date.UTC(y, m - 1, d));
      return dt.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      });
    };

    const renderHeatmap = (contributions, totalCount) => {
      ghGrid.innerHTML = "";
      ghMonths.innerHTML = "";

      if (!contributions || contributions.length === 0) return;

      // Pad start so column 1 begins on Sunday (0 = Sun .. 6 = Sat)
      const firstDateParts = contributions[0].date.split("-").map(Number);
      const firstDay = new Date(Date.UTC(firstDateParts[0], firstDateParts[1] - 1, firstDateParts[2])).getUTCDay();

      const cells = [];
      for (let i = 0; i < firstDay; i++) {
        cells.push(null);
      }
      contributions.forEach((entry) => cells.push(entry));

      const totalWeeks = Math.ceil(cells.length / 7);
      ghMonths.style.gridTemplateColumns = `repeat(${totalWeeks}, minmax(0, 1fr))`;

      let lastMonth = -1;
      for (let week = 0; week < totalWeeks; week++) {
        const labelEl = document.createElement("span");
        labelEl.className = "gh-month-label";

        const firstEntryInWeek = cells.slice(week * 7, week * 7 + 7).find(Boolean);
        if (firstEntryInWeek) {
          const monthIdx = Number(firstEntryInWeek.date.split("-")[1]) - 1;
          if (monthIdx !== lastMonth) {
            // Avoid colliding labels when the first partial column has <= 2 weeks before next month
            const twoWeeksAhead = cells.slice((week + 2) * 7, (week + 2) * 7 + 7).find(Boolean);
            const aheadMonthIdx = twoWeeksAhead ? Number(twoWeeksAhead.date.split("-")[1]) - 1 : monthIdx;
            if (week > 0 || aheadMonthIdx === monthIdx) {
              labelEl.textContent = MONTH_NAMES[monthIdx];
            }
            lastMonth = monthIdx;
          }
        }
        ghMonths.appendChild(labelEl);
      }

      const frag = document.createDocumentFragment();
      cells.forEach((entry) => {
        const cell = document.createElement("span");
        cell.className = "gh-cell";

        if (!entry) {
          cell.classList.add("is-empty");
          frag.appendChild(cell);
          return;
        }

        const level = Math.max(0, Math.min(4, Number(entry.level) || 0));
        const count = Number(entry.count) || 0;
        const label = `${count} contribution${count === 1 ? "" : "s"} on ${formatReadableDate(entry.date)}`;

        cell.dataset.level = String(level);
        cell.title = label;
        cell.setAttribute("aria-label", label);

        const showInfo = () => {
          if (ghHoverInfo) ghHoverInfo.textContent = label;
        };
        cell.addEventListener("mouseenter", showInfo);
        cell.addEventListener("click", showInfo);

        frag.appendChild(cell);
      });

      ghGrid.appendChild(frag);

      if (ghTotalBadge && typeof totalCount === "number") {
        ghTotalBadge.textContent = `${totalCount.toLocaleString()} contributions in the last year`;
      }

      // On mobile screens, scroll heatmap to the most recent weeks on the right
      const scrollWrap = ghGrid.closest(".gh-scroll-wrap");
      if (scrollWrap && window.innerWidth <= 800) {
        scrollWrap.scrollLeft = scrollWrap.scrollWidth;
      }
    };

    // Render empty placeholder grid immediately to avoid layout shift
    const today = new Date();
    const placeholder = [];
    for (let i = 364; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 86400000);
      placeholder.push({ date: d.toISOString().slice(0, 10), count: 0, level: 0 });
    }
    renderHeatmap(placeholder, null);

    fetch(`https://github-contributions-api.jogruber.de/v4/${GITHUB_USER}?y=last`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (Array.isArray(data.contributions) && data.contributions.length > 0) {
          const total = data.total && typeof data.total.lastYear === "number"
            ? data.total.lastYear
            : data.contributions.reduce((sum, item) => sum + (item.count || 0), 0);
          renderHeatmap(data.contributions, total);
        }
      })
      .catch(() => {
        if (ghTotalBadge) {
          ghTotalBadge.innerHTML = `<a href="https://github.com/${GITHUB_USER}" target="_blank" rel="noopener" class="inline-link">View live activity on GitHub ↗</a>`;
        }
      });
  }
})();
