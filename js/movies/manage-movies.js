// Admin Movie Management - List / Manage Page with Film & Status Filtering (manage-movies.js)

(function () {
  document.addEventListener("DOMContentLoaded", initManageMovies);

  let allMovies = [];
  let allReviews = [];

  function initManageMovies() {
    renderFlashMessage();
    loadCatalog();
    setupFilters();
  }

  function escapeHtml(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Display success/delete notification when redirected from add/edit/delete
  function renderFlashMessage() {
    const params = new URLSearchParams(window.location.search);
    const msg = params.get("msg");
    const title = params.get("title") ? decodeURIComponent(params.get("title")) : "Movie";

    if (!msg) return;

    let alertText = "";
    let alertType = "success";

    if (msg === "added") {
      alertText = `🎬 "${title}" was successfully added to the catalog!`;
    } else if (msg === "updated") {
      alertText = `✏️ "${title}" details were successfully updated!`;
    } else if (msg === "deleted") {
      alertText = `🗑️ "${title}" and all associated reviews were permanently deleted.`;
      alertType = "danger";
    }

    if (alertText) {
      const container = document.querySelector(".admin-container");
      if (container) {
        const alertDiv = document.createElement("div");
        alertDiv.className = `admin-alert admin-alert-${alertType}`;
        alertDiv.innerHTML = `
          <span>${escapeHtml(alertText)}</span>
          <button type="button" class="admin-alert-close" aria-label="Dismiss">&times;</button>
        `;
        alertDiv.querySelector(".admin-alert-close").addEventListener("click", function () {
          alertDiv.remove();
        });
        container.insertBefore(alertDiv, container.firstChild);
      }
    }
  }

  function loadCatalog() {
    allMovies = window.MetroStorage ? window.MetroStorage.get("movies") : [];
    allReviews = window.MetroStorage ? window.MetroStorage.get("reviews") : [];
    updateStats(allMovies);
    renderTable(allMovies);
    updateFilterCount(allMovies.length, allMovies.length);
  }

  function updateStats(movies) {
    const statsBox = document.querySelector(".admin-stats");
    if (!statsBox) return;

    const total = movies.length;
    const marvelCount = movies.filter(function (m) {
      return (m.category === "Marvel") || ((m.genre || "").toLowerCase().includes("action"));
    }).length;
    const egyptianCount = movies.filter(function (m) {
      return (m.category === "Egyptian") || ((m.genre || "").toLowerCase().includes("drama") || (m.genre || "").toLowerCase().includes("comedy"));
    }).length;

    statsBox.innerHTML = `
      <span>Total Titles: <strong>${total}</strong></span>
      <span>Marvel / Action: <strong>${marvelCount}</strong></span>
      <span>Egyptian / Drama: <strong>${egyptianCount}</strong></span>
    `;
  }

  function getMovieReviewSummary(movieId) {
    const reviews = allReviews.filter(function (r) {
      return String(r.movieId) === String(movieId);
    });
    const pendingCount = reviews.filter(function (r) { return r.status === "Pending"; }).length;
    const approvedCount = reviews.filter(function (r) { return r.status === "Approved"; }).length;
    return {
      total: reviews.length,
      pending: pendingCount,
      approved: approvedCount
    };
  }

  function renderStatusBadge(summary) {
    if (summary.pending > 0) {
      return `<span class="badge-status badge-pending" title="${summary.pending} review(s) waiting for moderation">⏳ ${summary.pending} Pending</span>`;
    }
    if (summary.approved > 0) {
      return `<span class="badge-status badge-approved" title="${summary.approved} review(s) approved">✓ Active (${summary.approved})</span>`;
    }
    return `<span class="badge-status badge-none" title="No reviews submitted yet">— No Reviews</span>`;
  }

  function renderTable(movies) {
    const tbody = document.querySelector(".admin-table tbody");
    if (!tbody) return;

    tbody.innerHTML = "";

    if (!movies || movies.length === 0) {
      const emptyRow = document.createElement("tr");
      emptyRow.innerHTML = `
        <td colspan="8" style="text-align: center; padding: 30px; color: #a89f91;">
          No movies match the selected filters.
          <button type="button" id="btn-empty-reset" class="btn btn-secondary btn-sm" style="margin-left: 10px;">Reset Filters</button>
        </td>
      `;
      tbody.appendChild(emptyRow);

      const resetBtn = document.getElementById("btn-empty-reset");
      if (resetBtn) {
        resetBtn.addEventListener("click", clearFilters);
      }
      return;
    }

    movies.forEach(function (movie) {
      const tr = document.createElement("tr");
      const year = movie.releaseYear || movie.year || "N/A";
      const genre = movie.genre || "General";
      const director = movie.director || "N/A";
      const desc = movie.description || "";
      const summary = getMovieReviewSummary(movie.id);

      tr.innerHTML = `
        <td class="col-id">${movie.id}</td>
        <td class="col-title">${escapeHtml(movie.title)}</td>
        <td><span class="badge-genre">${escapeHtml(genre)}</span></td>
        <td>${year}</td>
        <td>${escapeHtml(director)}</td>
        <td>${renderStatusBadge(summary)}</td>
        <td class="col-desc">${escapeHtml(desc)}</td>
        <td>
          <div class="table-actions">
            <a href="movie-details.html?id=${movie.id}" class="btn btn-secondary btn-sm" title="View details">View</a>
            <a href="edit-movie.html?id=${movie.id}" class="btn btn-outline btn-sm" title="Edit this movie">Edit</a>
            <a href="delete-movie.html?id=${movie.id}" class="btn btn-danger btn-sm" title="Delete this movie">Delete</a>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  // Set up live filtering by Film and Status
  function setupFilters() {
    const filmInput = document.getElementById("filter-film");
    const statusSelect = document.getElementById("filter-status");
    const clearBtn = document.getElementById("btn-clear-filters");

    if (filmInput) {
      filmInput.addEventListener("input", applyFilters);
    }

    if (statusSelect) {
      statusSelect.addEventListener("change", applyFilters);
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", clearFilters);
    }
  }

  function applyFilters() {
    const filmInput = document.getElementById("filter-film");
    const statusSelect = document.getElementById("filter-status");

    const filmQuery = filmInput ? filmInput.value.trim().toLowerCase() : "";
    const statusQuery = statusSelect ? statusSelect.value : "";

    const filtered = allMovies.filter(function (movie) {
      // 1. Film filter: checks title and director
      if (filmQuery) {
        const titleMatch = (movie.title || "").toLowerCase().includes(filmQuery);
        const directorMatch = (movie.director || "").toLowerCase().includes(filmQuery);
        if (!titleMatch && !directorMatch) {
          return false;
        }
      }

      // 2. Status filter
      if (statusQuery) {
        const summary = getMovieReviewSummary(movie.id);

        if (statusQuery === "pending") {
          return summary.pending > 0;
        }
        if (statusQuery === "approved") {
          return summary.approved > 0;
        }
        if (statusQuery === "no-reviews") {
          return summary.total === 0;
        }
        if (statusQuery === "active") {
          return true; // All movies in the catalog are active
        }
      }

      return true;
    });

    renderTable(filtered);
    updateFilterCount(filtered.length, allMovies.length);
  }

  function clearFilters() {
    const filmInput = document.getElementById("filter-film");
    const statusSelect = document.getElementById("filter-status");

    if (filmInput) filmInput.value = "";
    if (statusSelect) statusSelect.value = "";

    renderTable(allMovies);
    updateFilterCount(allMovies.length, allMovies.length);
  }

  function updateFilterCount(showing, total) {
    const countSpan = document.getElementById("filter-count");
    if (!countSpan) return;

    if (showing === total) {
      countSpan.textContent = `Showing all ${total} movies`;
    } else {
      countSpan.textContent = `Showing ${showing} of ${total} movies`;
    }
  }
})();
