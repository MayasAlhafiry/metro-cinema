// Admin Movie Management - Add Movie (add-movie.js)

(function () {
  document.addEventListener("DOMContentLoaded", initAddMovie);

  function initAddMovie() {
    const form = document.querySelector(".admin-form");
    if (!form) return;

    const idInput = document.getElementById("movie-id");
    const titleInput = document.getElementById("movie-title");
    const genreSelect = document.getElementById("movie-genre");
    const yearInput = document.getElementById("release-year");
    const directorInput = document.getElementById("director");
    const descTextarea = document.getElementById("description");
    const durationInput = document.getElementById("duration");
    const posterInput = document.getElementById("poster");

    // 1. System-generated ID: ID is never typed into a form
    if (idInput) {
      idInput.readOnly = true;
      idInput.removeAttribute("required");
      const nextId = localStorage.getItem("metroCinema:movies_nextId") || "13";
      idInput.value = nextId;
      idInput.placeholder = "Auto-assigned (#" + nextId + ")";
    }

    // 2. Set the release year's max to next year
    const nextYear = new Date().getFullYear() + 1;
    if (yearInput) {
      yearInput.setAttribute("max", String(nextYear));
      yearInput.setAttribute("min", "1888");
      yearInput.setAttribute("step", "1");
      const hint = yearInput.parentElement.querySelector(".form-hint");
      if (hint) {
        hint.textContent = "Between 1888 and " + nextYear;
      }
    }

    // Reset validity on change
    if (titleInput && yearInput) {
      titleInput.addEventListener("input", function () {
        titleInput.setCustomValidity("");
      });
      yearInput.addEventListener("input", function () {
        titleInput.setCustomValidity("");
      });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      const title = (titleInput.value || "").trim();
      const genre = (genreSelect.value || "").trim();
      const releaseYear = Number(yearInput.value);
      const director = (directorInput.value || "").trim();
      const description = (descTextarea.value || "").trim();
      const duration = durationInput && durationInput.value ? Number(durationInput.value) : null;
      const poster = posterInput && posterInput.value.trim() ? posterInput.value.trim() : "images/default-movie.jpg";

      // Director pattern check: letters, spaces, dots, hyphens only
      const directorPattern = /^[A-Za-z\s.\-]+$/;
      if (!directorPattern.test(director)) {
        directorInput.setCustomValidity("Director name must contain letters, spaces, dots, and hyphens only.");
        directorInput.reportValidity();
        return;
      } else {
        directorInput.setCustomValidity("");
      }

      // Check duplicate title and release year (ignoring case)
      const existingMovies = window.MetroStorage ? window.MetroStorage.get("movies") : [];
      const isDuplicate = existingMovies.some(function (movie) {
        const mYear = Number(movie.releaseYear || movie.year);
        return (
          movie.title.trim().toLowerCase() === title.toLowerCase() &&
          mYear === releaseYear
        );
      });

      if (isDuplicate) {
        titleInput.setCustomValidity(`A movie titled "${title}" released in ${releaseYear} already exists.`);
        titleInput.reportValidity();
        showErrorMessage(`A movie titled "${title}" released in ${releaseYear} already exists in the catalog.`);
        return;
      }

      // Read current session user
      let sessionUser = null;
      try {
        sessionUser = JSON.parse(sessionStorage.getItem("metroCinema:session") || "null");
      } catch (err) {
        sessionUser = null;
      }

      // Determine category for catalog browsing
      let category = "Other";
      const gLower = genre.toLowerCase();
      if (gLower.includes("action") || gLower.includes("adventure") || gLower.includes("sci-fi")) {
        category = "Action & Adventure";
      } else if (gLower.includes("comedy")) {
        category = "Comedy";
      } else if (gLower.includes("drama") || gLower.includes("thriller") || gLower.includes("mystery")) {
        category = "Drama & Mystery";
      }

      const movieRecord = {
        title: title,
        genre: genre,
        category: category,
        releaseYear: releaseYear,
        year: releaseYear,
        director: director,
        description: description,
        duration: duration,
        poster: poster,
        createdBy: sessionUser ? sessionUser.id || sessionUser.username : "admin"
      };

      try {
        const saved = window.MetroStorage.add("movies", movieRecord);
        window.location.href = `manage-movies.html?msg=added&title=${encodeURIComponent(saved.title || title)}`;
      } catch (err) {
        console.error("Error saving movie:", err);
        showErrorMessage("An error occurred while saving the movie.");
      }
    });
  }

  function showErrorMessage(msg) {
    let errorBox = document.querySelector(".admin-alert-danger");
    if (!errorBox) {
      errorBox = document.createElement("div");
      errorBox.className = "admin-alert admin-alert-danger";
      const container = document.querySelector(".admin-card");
      if (container) {
        container.insertBefore(errorBox, container.firstChild);
      }
    }
    errorBox.innerHTML = `
      <span>⚠️ ${escapeHtml(msg)}</span>
      <button type="button" class="admin-alert-close" aria-label="Dismiss">&times;</button>
    `;
    errorBox.querySelector(".admin-alert-close").addEventListener("click", function () {
      errorBox.remove();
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
