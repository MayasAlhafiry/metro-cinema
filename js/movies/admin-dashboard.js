// Admin Dashboard Dynamic Statistics & Recent Reviews (admin-dashboard.js)

(function () {
  document.addEventListener("DOMContentLoaded", initAdminDashboard);

  function initAdminDashboard() {
    if (!window.MetroStorage) return;

    const movies = window.MetroStorage.get("movies") || [];
    const reviews = window.MetroStorage.get("reviews") || [];
    const users = window.MetroStorage.get("users") || [];

    renderStats(movies, reviews);
    renderPendingTable(reviews, movies, users);
    renderRecentDecisions(reviews, movies, users);
  }

  function escapeHtml(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDate(isoStr) {
    if (!isoStr) return "Recent";
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return String(isoStr);
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }

  function renderStats(movies, reviews) {
    const movieCount = movies.length;
    const pendingCount = reviews.filter(function (r) { return r.status === "Pending"; }).length;
    const acceptedCount = reviews.filter(function (r) { return r.status === "Approved"; }).length;
    const rejectedCount = reviews.filter(function (r) { return r.status === "Rejected"; }).length;

    const cards = document.querySelectorAll(".stat-card");
    if (cards.length >= 4) {
      cards[0].querySelector(".stat-number").textContent = movieCount;
      cards[1].querySelector(".stat-number").textContent = pendingCount;
      cards[2].querySelector(".stat-number").textContent = acceptedCount;
      cards[3].querySelector(".stat-number").textContent = rejectedCount;
    }
  }

  function renderPendingTable(reviews, movies, users) {
    const tbody = document.querySelector(".admin-table tbody");
    if (!tbody) return;

    tbody.innerHTML = "";

    // Filter pending reviews and sort latest first
    const pending = reviews
      .filter(function (r) { return r.status === "Pending"; })
      .sort(function (a, b) { return Number(b.id) - Number(a.id); });

    if (pending.length === 0) {
      const emptyRow = document.createElement("tr");
      emptyRow.innerHTML = `
        <td colspan="6" style="text-align: center; padding: 30px; color: #a89f91;">
          No pending reviews waiting for moderation.
        </td>
      `;
      tbody.appendChild(emptyRow);
      return;
    }

    pending.slice(0, 5).forEach(function (review) {
      const movie = movies.find(function (m) { return String(m.id) === String(review.movieId); });
      const user = users.find(function (u) { return String(u.id) === String(review.userId); });

      const movieTitle = movie ? movie.title : `Movie #${review.movieId}`;
      const userName = user ? user.username : (review.reviewer || `User #${review.userId}`);
      const stars = "★".repeat(Math.max(1, Math.min(5, Number(review.rating) || 5))) +
                    "☆".repeat(Math.max(0, 5 - (Number(review.rating) || 5)));
      const submittedDate = formatDate(review.reviewDate);

      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="col-id">${review.id}</td>
        <td class="col-title">${escapeHtml(movieTitle)}</td>
        <td>${escapeHtml(userName)}</td>
        <td><span class="stars">${stars}</span></td>
        <td>${submittedDate}</td>
        <td><a href="review-requests.html#review-${review.id}" class="btn btn-outline btn-sm">Review</a></td>
      `;
      tbody.appendChild(tr);
    });
  }

  function renderRecentDecisions(reviews, movies, users) {
    const list = document.querySelector(".decision-list");
    if (!list) return;

    list.innerHTML = "";

    const decided = reviews
      .filter(function (r) { return r.status === "Approved" || r.status === "Rejected"; })
      .sort(function (a, b) { return Number(b.id) - Number(a.id); });

    if (decided.length === 0) {
      list.innerHTML = `<li style="color: #a89f91; padding: 10px 0;">No review decisions recorded yet.</li>`;
      return;
    }

    decided.slice(0, 5).forEach(function (review) {
      const movie = movies.find(function (m) { return String(m.id) === String(review.movieId); });
      const user = users.find(function (u) { return String(u.id) === String(review.userId); });

      const movieTitle = movie ? movie.title : `Movie #${review.movieId}`;
      const userName = user ? user.username : (review.reviewer || `User #${review.userId}`);
      const isAccepted = review.status === "Approved";
      const statusClass = isAccepted ? "status-accepted" : "status-rejected";
      const statusLabel = isAccepted ? "Accepted" : "Rejected";

      const li = document.createElement("li");
      li.innerHTML = `
        <span class="status ${statusClass}">${statusLabel}</span>
        Review #${review.id} on <strong>${escapeHtml(movieTitle)}</strong> by ${escapeHtml(userName)}
      `;
      list.appendChild(li);
    });
  }
})();
