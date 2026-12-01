function displayMyReviews() {
    const container = document.getElementById("reviews-container");
    const user = getCurrentUser();

    if (!user) {
        window.location.href = "login.html";
        return;
    }

    let reviews = getUserReviews(user.id);

    const movieFilter =
        document.getElementById("movie-filter").value;

    const statusFilter =
        document.getElementById("status-filter").value;

    // Filter reviews by movie and status
    reviews = reviews.filter(function (review) {

        const matchesMovie =
            movieFilter === "" ||
            String(review.movieId) === movieFilter;

        const matchesStatus =
            statusFilter === "" ||
            review.status === statusFilter;

        return matchesMovie && matchesStatus;
    });

    container.innerHTML = "";

    // Empty state
    if (reviews.length === 0) {

        if (movieFilter === "" && statusFilter === "") {
            container.textContent =
                "You have not submitted any reviews yet.";
        } else {
            container.textContent =
                "No reviews match your filters.";
        }

        return;
    }

    // Display reviews
    reviews.forEach(function (review) {

        const movie = MetroStorage.get("movies", review.movieId);

        if (!movie) {
            return;
        }

        const card = document.createElement("article");

        card.className = "my-review-card";

        card.innerHTML = `
            <h2></h2>
            <p class="review-rating"></p>
            <span class="review-status"></span>
            <p class="review-text"></p>
            <p class="review-date"></p>
            <a class="review-movie-link">View Movie</a>
        `;

        card.querySelector("h2").textContent = movie.title;

        card.querySelector(".review-rating").textContent =
            "★".repeat(review.rating) +
            "☆".repeat(5 - review.rating);

        const status = card.querySelector(".review-status");

        status.textContent = review.status;

        status.classList.add(review.status.toLowerCase());

        card.querySelector(".review-text").textContent =
            review.comment;

        card.querySelector(".review-date").textContent =
            "Submitted: " +
            new Date(review.reviewDate).toLocaleDateString();

        card.querySelector(".review-movie-link").href =
            "movie-details.html?id=" + movie.id;

        // Display rejection message
        if (review.status === "Rejected") {

            const message = document.createElement("div");

            message.className = "rejection-message";

            message.textContent =
                "Rejection Reason: " + review.rejectionMessage;

            card.insertBefore(
                message,
                card.querySelector(".review-date")
            );
        }

        // Review actions
        const actions = document.createElement("div");
        actions.className = "review-actions";

        // Edit button
        const editButton = document.createElement("button");

        editButton.type = "button";

        editButton.textContent =
            review.status === "Rejected"
                ? "Edit & Resubmit"
                : "Edit";

        editButton.className = "edit-review-btn";

        editButton.addEventListener("click", function () {
            showEditForm(card, review);
        });

        // Delete or Cancel button
        const deleteButton = document.createElement("button");

        deleteButton.type = "button";

        deleteButton.textContent =
            review.status === "Pending"
                ? "Cancel Request"
                : "Delete";

        deleteButton.className = "delete-review-btn";

        deleteButton.addEventListener("click", function () {

            const confirmed = confirm(
                "Are you sure you want to remove this review?"
            );

            if (!confirmed) {
                return;
            }

            try {
                const success = deleteReview(
                    review.id,
                    review.status === "Pending"
                );

                if (success) {
                    alert("Review removed successfully.");
                    displayMyReviews();
                }

            } catch (error) {
                alert("Delete error: " + error.message);
            }
        });

        actions.appendChild(editButton);
        actions.appendChild(deleteButton);

        card.appendChild(actions);
        container.appendChild(card);
    });
}


// Edit review form
function showEditForm(card, review) {

    if (card.querySelector(".edit-review-form")) {
        return;
    }

    const form = document.createElement("form");

    form.className = "edit-review-form";

    form.innerHTML = `
        <h3>Edit Your Review</h3>

        <label>Rating:</label>

        <select name="rating" required>
            <option value="1">1 Star</option>
            <option value="2">2 Stars</option>
            <option value="3">3 Stars</option>
            <option value="4">4 Stars</option>
            <option value="5">5 Stars</option>
        </select>

        <label>Comment:</label>

        <textarea name="comment"
                  required
                  minlength="10"
                  maxlength="500"></textarea>

        <div class="review-actions">

            <button type="submit">
                Save Changes
            </button>

            <button type="button"
                    class="cancel-edit-btn">
                Cancel
            </button>

        </div>
    `;

    const ratingInput =
        form.querySelector('[name="rating"]');

    const commentInput =
        form.querySelector('[name="comment"]');

    // Load existing review data
    ratingInput.value = review.rating;
    commentInput.value = review.comment;

    // Save changes
    form.addEventListener("submit", function (event) {

        event.preventDefault();

        const rating = Number(ratingInput.value);
        const comment = commentInput.value.trim();

        try {
            const success = updateReview(
                review.id,
                rating,
                comment
            );

            if (success) {
                alert("Review updated. Waiting for approval.");

                window.location.href = "my-reviews.html";
            }

        } catch (error) {
            console.error(error);
            alert("Update error: " + error.message);
        }
    });

    // Cancel editing
    form.querySelector(".cancel-edit-btn")
        .addEventListener("click", function () {
            form.remove();
        });

    card.appendChild(form);
}


// Initialize movie and status filters
function initializeFilters() {

    const movieFilter =
        document.getElementById("movie-filter");

    const statusFilter =
        document.getElementById("status-filter");

    const clearButton =
        document.getElementById("clear-filters");

    const movies = MetroStorage.get("movies");

    // Load movies dynamically
    movies.forEach(function (movie) {

        const option = document.createElement("option");

        option.value = movie.id;
        option.textContent = movie.title;

        movieFilter.appendChild(option);
    });

    // Filter by movie
    movieFilter.addEventListener("change", function () {
        displayMyReviews();
    });

    // Filter by status
    statusFilter.addEventListener("change", function () {
        displayMyReviews();
    });

    // Clear all filters
    clearButton.addEventListener("click", function () {

        movieFilter.value = "";
        statusFilter.value = "";

        displayMyReviews();
    });
}


// Initialize page
initializeFilters();
displayMyReviews();