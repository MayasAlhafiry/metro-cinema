// Admin Movie Management - Edit Movie (edit-movie.js)

(function () {
  document.addEventListener("DOMContentLoaded", initEditMovie);

  function initEditMovie() {
    const params = new URLSearchParams(window.location.search);
    const movieId = params.get("id");

    if (!movieId) {
      showNotFound("No movie ID was provided.");
      return;
    }

    const movie = window.MetroStorage ? window.MetroStorage.get("movies", movieId) : null;
    if (!movie) {
      showNotFound(`Movie with ID #${movieId} was not found in the catalog.`);
      return;
    }

    prefillForm(movie);
    setupSubmit(movie);
  }

  function showNotFound(message) {
    const card = document.querySelector(".admin-card");
    if (!card) return;

    card.innerHTML = `
      <div class="admin-alert admin-alert-danger" style="margin-bottom: 25px;">
        <span>⚠️ ${escapeHtml(message)}</span>
      </div>
      <p style="color: #f3ead7; margin-bottom: 20px;">The requested movie could not be loaded for editing.</p>
      <a href="manage-movies.html" class="btn btn-primary">Return to Manage Movies</a>
    `;
  }

  function prefillForm(movie) {
    const banner = document.querySelector(".editing-banner span");
    if (banner) {
      banner.innerHTML = `Currently editing: <strong>#${movie.id} · ${escapeHtml(movie.title)}</strong>`;
    }

    const idInput = document.getElementById("edit-id");
    const titleInput = document.getElementById("edit-title");
    const genreSelect = document.getElementById("edit-genre");
    const yearInput = document.getElementById("edit-year");
    const directorInput = document.getElementById("edit-director");
    const descTextarea = document.getElementById("edit-description");
    const durationInput = document.getElementById("edit-duration");
    const posterInput = document.getElementById("edit-poster");

    if (idInput) idInput.value = movie.id;
    if (titleInput) titleInput.value = movie.title || "";
    if (genreSelect) genreSelect.value = movie.genre || "";
    if (yearInput) yearInput.value = movie.releaseYear || movie.year || "";
    if (directorInput) directorInput.value = movie.director || "";
    if (descTextarea) descTextarea.value = movie.description || "";
    if (durationInput) durationInput.value = movie.duration || "";
    if (posterInput) posterInput.value = movie.poster || "";

    // Set max year
    const nextYear = new Date().getFullYear() + 1;
    if (yearInput) {
      yearInput.setAttribute("max", String(nextYear));
      yearInput.setAttribute("min", "1888");
      yearInput.setAttribute("step", "1");
    }
  }

  function setupSubmit(currentMovie) {
    const form = document.querySelector(".admin-form");
    if (!form) return;

    const titleInput = document.getElementById("edit-title");
    const genreSelect = document.getElementById("edit-genre");
    const yearInput = document.getElementById("edit-year");
    const directorInput = document.getElementById("edit-director");
    const descTextarea = document.getElementById("edit-description");
    const durationInput = document.getElementById("edit-duration");
    const posterInput = document.getElementById("edit-poster");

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
      const poster = posterInput && posterInput.value.trim() ? posterInput.value.trim() : (currentMovie.poster || "images/default-movie.jpg");

      // Director pattern: letters, spaces, dots, hyphens only
      const directorPattern = /^[A-Za-z\s.\-]+$/;
      if (!directorPattern.test(director)) {
        directorInput.setCustomValidity("Director name must contain letters, spaces, dots, and hyphens only.");
        directorInput.reportValidity();
        return;
      } else {
        directorInput.setCustomValidity("");
      }

      // Check duplicate title and release year, skipping current movie
      const allMovies = window.MetroStorage ? window.MetroStorage.get("movies") : [];
      const isDuplicate = allMovies.some(function (m) {
        if (String(m.id) === String(currentMovie.id)) return false;
        const mYear = Number(m.releaseYear || m.year);
        return (
          m.title.trim().toLowerCase() === title.toLowerCase() &&
          mYear === releaseYear
        );
      });

      if (isDuplicate) {
        titleInput.setCustomValidity(`Another movie titled "${title}" released in ${releaseYear} already exists.`);
        titleInput.reportValidity();
        showErrorMessage(`Another movie titled "${title}" released in ${releaseYear} already exists in the catalog.`);
        return;
      }

      // Determine updated category
      let category = currentMovie.category || "Other";
      const gLower = genre.toLowerCase();
      if (gLower.includes("action") || gLower.includes("adventure") || gLower.includes("sci-fi")) {
        category = "Action & Adventure";
      } else if (gLower.includes("comedy")) {
        category = "Comedy";
      } else if (gLower.includes("drama") || gLower.includes("thriller") || gLower.includes("mystery")) {
        category = "Drama & Mystery";
      }

      const changes = {
        title: title,
        genre: genre,
        category: category,
        releaseYear: releaseYear,
        year: releaseYear,
        director: director,
        description: description,
        duration: duration,
        poster: poster
      };

      try {
        const updated = window.MetroStorage.update("movies", currentMovie.id, changes);
        if (updated) {
          window.location.href = `manage-movies.html?msg=updated&title=${encodeURIComponent(updated.title || title)}`;
        } else {
          showErrorMessage("Failed to update movie record in storage.");
        }
      } catch (err) {
        console.error("Error updating movie:", err);
        showErrorMessage("An error occurred while updating the movie.");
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
