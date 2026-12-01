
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
    renderMasterSection();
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
  // ---------- Master Admin: approve / reject new administrator accounts ----------
  // The section is hidden for normal admins. The real permission check is inside
  // AdminReviews.decideAdminAccount(), so hiding the section is only cosmetic.

  function renderMasterSection() {
    var section = document.getElementById("master-section");
    var service = window.AdminReviews;
    if (!section || !service) return;

    if (!service.isMasterAdmin(service.currentAdmin())) {
      section.hidden = true;
      return;
    }
    section.hidden = false;

    var body = document.getElementById("admin-requests-body");
    body.textContent = "";

    // every admin account except the master himself; Pending ones first
    var accounts = service.getAdminAccounts()
      .filter(function (u) { return u.isMaster !== true; })
      .sort(function (a, b) {
        var aPending = service.adminStatusOf(a) === "Pending" ? 0 : 1;
        var bPending = service.adminStatusOf(b) === "Pending" ? 0 : 1;
        return aPending - bPending || Number(b.id) - Number(a.id);
      });

    if (accounts.length === 0) {
      var emptyRow = document.createElement("tr");
      var emptyCell = document.createElement("td");
      emptyCell.colSpan = 5;
      emptyCell.style.textAlign = "center";
      emptyCell.textContent = "No other administrator accounts have been created yet.";
      emptyRow.appendChild(emptyCell);
      body.appendChild(emptyRow);
      return;
    }

    accounts.forEach(function (account) {
      var status = service.adminStatusOf(account);
      var tr = document.createElement("tr");

      function cell(text, className) {
        var td = document.createElement("td");
        if (className) td.className = className;
        td.textContent = text;
        tr.appendChild(td);
        return td;
      }

      cell(account.id, "col-id");
      cell(account.username, "col-title");
      cell(account.email);

      var statusCell = document.createElement("td");
      var badge = document.createElement("span");
      var badgeClass = status === "Approved" ? "accepted" : status.toLowerCase();
      badge.className = "status status-" + badgeClass;
      badge.textContent = status;
      statusCell.appendChild(badge);
      tr.appendChild(statusCell);

      var actionCell = document.createElement("td");
      if (status === "Pending") {
        var approve = document.createElement("button");
        approve.type = "button";
        approve.className = "btn btn-primary btn-sm";
        approve.textContent = "Approve";
        approve.dataset.decision = "approve";
        approve.dataset.id = account.id;

        var reject = document.createElement("button");
        reject.type = "button";
        reject.className = "btn btn-danger btn-sm";
        reject.textContent = "Reject";
        reject.dataset.decision = "reject";
        reject.dataset.id = account.id;

        var wrap = document.createElement("div");
        wrap.className = "table-actions";
        wrap.appendChild(approve);
        wrap.appendChild(reject);
        actionCell.appendChild(wrap);
      } else {
        actionCell.textContent = "Decided";
      }
      tr.appendChild(actionCell);
      body.appendChild(tr);
    });
  }

  // one click listener on the table body (buttons are drawn by JS, so we delegate)
  document.addEventListener("click", function (event) {
    var button = event.target.closest("#admin-requests-body button[data-decision]");
    if (!button || !window.AdminReviews) return;

    var result = window.AdminReviews.decideAdminAccount(button.dataset.id, button.dataset.decision);

    var box = document.getElementById("master-message");
    box.textContent = "";
    var banner = document.createElement("div");
    banner.className = "admin-alert " + (result.ok ? "admin-alert-success" : "admin-alert-danger");
    banner.textContent = result.message;
    box.appendChild(banner);

    renderMasterSection();
  });
})();
