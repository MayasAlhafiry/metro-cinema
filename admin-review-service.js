

(function () {
  var SESSION_KEY = "metroCinema:session";
  var MIN_REJECT = 10;
  var MAX_REJECT = 300;

  function getSession() {
    try {
      return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
    } catch (err) {
      return null;
    }
  }

  function currentAdmin() {
    var session = getSession();
    if (!session || session.role !== "admin") {
      return null;
    }
    var user = MetroStorage.get("users", session.id);
    return user && user.role === "admin" ? user : null;
  }

  function isMasterAdmin(user) {
    return !!(user && user.role === "admin" && user.isMaster === true);
  }

  function getAllRows() {
    var movies = MetroStorage.get("movies") || [];
    var users = MetroStorage.get("users") || [];

    var rows = (MetroStorage.get("reviews") || []).map(function (review) {
      var movie = movies.find(function (m) { return String(m.id) === String(review.movieId); });
      var user = users.find(function (u) { return String(u.id) === String(review.userId); });
      return {
        review: review,
        movie: movie || null,
        movieTitle: movie ? movie.title : "Deleted movie (#" + review.movieId + ")",
        category: movie && movie.category ? movie.category : "",
        username: user ? user.username : "Deleted user (#" + review.userId + ")"
      };
    });

    rows.sort(function (a, b) {
      var aPending = a.review.status === "Pending" ? 0 : 1;
      var bPending = b.review.status === "Pending" ? 0 : 1;
      if (aPending !== bPending) {
        return aPending - bPending;
      }
      return Number(b.review.id) - Number(a.review.id);
    });

    return rows;
  }

  function filterRows(rows, filters) {
    var movieId = filters && filters.movieId ? String(filters.movieId) : "";
    var status = filters && filters.status ? filters.status : "";

    return rows.filter(function (row) {
      var okMovie = movieId === "" || String(row.review.movieId) === movieId;
      var okStatus = status === "" || row.review.status === status;
      return okMovie && okStatus;
    });
  }

  function countByStatus() {
    var counts = { Pending: 0, Approved: 0, Rejected: 0 };
    (MetroStorage.get("reviews") || []).forEach(function (r) {
      if (counts[r.status] !== undefined) {
        counts[r.status] += 1;
      }
    });
    return counts;
  }

  function checkCanDecide(reviewId) {
    if (!currentAdmin()) {
      return { ok: false, message: "Only an administrator can moderate reviews." };
    }
    var review = MetroStorage.get("reviews", reviewId);
    if (!review) {
      return { ok: false, message: "This review no longer exists." };
    }
    if (review.status !== "Pending") {
      return { ok: false, message: "Review #" + review.id + " was already " + review.status.toLowerCase() + "." };
    }
    return { ok: true, review: review };
  }

  function approveReview(reviewId) {
    var check = checkCanDecide(reviewId);
    if (!check.ok) {
      return check;
    }
    MetroStorage.update("reviews", reviewId, { status: "Approved", rejectionMessage: "" });
    return { ok: true, message: "Review #" + check.review.id + " was approved and is now public." };
  }

  function rejectReview(reviewId, message) {
    var check = checkCanDecide(reviewId);
    if (!check.ok) {
      return check;
    }

    var text = String(message || "").trim();
    if (text.length < MIN_REJECT || text.length > MAX_REJECT) {
      return {
        ok: false,
        message: "The rejection message must be between " + MIN_REJECT + " and " + MAX_REJECT + " characters."
      };
    }

    MetroStorage.update("reviews", reviewId, { status: "Rejected", rejectionMessage: text });
    return { ok: true, message: "Review #" + check.review.id + " was rejected. The user will see your message." };
  }

  function getAdminAccounts() {
    return (MetroStorage.get("users") || []).filter(function (u) {
      return u.role === "admin";
    });
  }

  function adminStatusOf(user) {
    return user.adminStatus || "Approved";
  }

  function decideAdminAccount(userId, decision) {
    var master = currentAdmin();
    if (!isMasterAdmin(master)) {
      return { ok: false, message: "Only the Master Admin can approve administrator accounts." };
    }

    var target = MetroStorage.get("users", userId);
    if (!target || target.role !== "admin") {
      return { ok: false, message: "That administrator account was not found." };
    }
    if (target.isMaster === true) {
      return { ok: false, message: "The Master Admin account cannot be changed." };
    }
    if (adminStatusOf(target) !== "Pending") {
      return { ok: false, message: target.username + " was already " + adminStatusOf(target).toLowerCase() + "." };
    }

    var newStatus = decision === "approve" ? "Approved" : "Rejected";
    MetroStorage.update("users", userId, { adminStatus: newStatus });
    return { ok: true, message: "Administrator " + target.username + " was " + newStatus.toLowerCase() + "." };
  }

  function starsText(rating) {
    var n = Math.max(0, Math.min(5, Number(rating) || 0));
    return "★".repeat(n) + "☆".repeat(5 - n);
  }

  function formatDate(iso) {
    var d = new Date(iso);
    if (!iso || isNaN(d.getTime())) {
      return "Unknown date";
    }
    var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return d.getDate() + " " + months[d.getMonth()] + " " + d.getFullYear();
  }

  window.AdminReviews = {
    starsText: starsText,
    formatDate: formatDate,
    MIN_REJECT: MIN_REJECT,
    MAX_REJECT: MAX_REJECT,
    currentAdmin: currentAdmin,
    isMasterAdmin: isMasterAdmin,
    getAllRows: getAllRows,
    filterRows: filterRows,
    countByStatus: countByStatus,
    approveReview: approveReview,
    rejectReview: rejectReview,
    getAdminAccounts: getAdminAccounts,
    adminStatusOf: adminStatusOf,
    decideAdminAccount: decideAdminAccount
  };
})();
