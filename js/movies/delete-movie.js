// Admin Movie Management - Delete Movie (delete-movie.js)

(function () {
  document.addEventListener("DOMContentLoaded", initDeleteMovie);

  function initDeleteMovie() {
    const params = new URLSearchParams(window.location.search);
    const movieId = params.get("id");

    if (!movieId) {
      showNotFound("No movie ID was specified.");
      return;
    }

    const movie = window.MetroStorage ? window.MetroStorage.get("movies", movieId) : null;
    if (!movie) {
      showNotFound(`Movie with ID #${movieId} was not found in the catalog.`);
      return;
    }

    // Find all reviews associated with this movie
    const associatedReviews = window.MetroStorage.find("reviews", function (r) {
      return String(r.movieId) === String(movie.id);
    });

    renderSummary(movie, associatedReviews);
    setupDelete(movie, associatedReviews);
  }

  function showNotFound(message) {
    const card = document.querySelector(".delete-card");
    if (!card) return;

    card.innerHTML = `
      <div class="delete-alert" role="alert" style="border-left-color: #8f2a3a;">
        <h3>Movie Not Found</h3>
        <p>${escapeHtml(message)}</p>
      </div>
      <div class="form-actions" style="border-top: none; padding-top: 10px;">
        <a href="manage-movies.html" class="btn btn-secondary">Back to Manage Movies</a>
      </div>
    `;
  }

  function renderSummary(movie, reviews) {
    const summaryBox = document.querySelector(".movie-summary-box");
    if (summaryBox) {
      const year = movie.releaseYear || movie.year || "N/A";
      summaryBox.innerHTML = `
        <h4>${escapeHtml(movie.title)}</h4>
        <div class="movie-summary-details">
          <p><strong>Movie ID:</strong> #${movie.id}</p>
          <p><strong>Release Year:</strong> ${year}</p>
          <p><strong>Genre:</strong> ${escapeHtml(movie.genre || "General")}</p>
          <p><strong>Director:</strong> ${escapeHtml(movie.director || "N/A")}</p>
        </div>
        <p class="movie-summary-desc">
          <strong>Description:</strong> ${escapeHtml(movie.description || "")}
        </p>
      `;
    }

    const alertBox = document.querySelector(".delete-alert");
    if (alertBox) {
      const count = reviews.length;
      let reviewNotice = "";
      if (count > 0) {
        reviewNotice = `<p style="margin-top: 10px; color: #ffd166;">
          ⚠️ <strong>Notice:</strong> There are <strong>${count}</strong> user review(s) associated with this movie.
          Confirming deletion will permanently delete all associated reviews from the database as well.
        </p>`;
      } else {
        reviewNotice = `<p style="margin-top: 10px; color: #a89f91;">There are currently no reviews associated with this movie.</p>`;
      }

      alertBox.innerHTML = `
        <h3>Are you sure you want to delete this movie?</h3>
        <p>This action is permanent and cannot be undone. Removing this movie will delete it from the catalog.</p>
        ${reviewNotice}
      `;
    }

    const idInput = document.querySelector('input[name="movie_id"]');
    if (idInput) {
      idInput.value = movie.id;
    }
  }

  function setupDelete(movie, reviews) {
    const form = document.querySelector(".delete-card form");
    if (!form) return;

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      try {
        // Cascade delete all associated reviews
        reviews.forEach(function (rev) {
          window.MetroStorage.delete("reviews", rev.id);
        });

        // Delete the movie
        window.MetroStorage.delete("movies", movie.id);

        // Redirect to catalog with deletion alert
        window.location.href = `manage-movies.html?msg=deleted&title=${encodeURIComponent(movie.title)}`;
      } catch (err) {
        console.error("Error during cascade deletion:", err);
        alert("An error occurred while attempting to delete the movie.");
      }
    });
  }

  function escapeHtml(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
})();
