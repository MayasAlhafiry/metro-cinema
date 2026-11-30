const reviewForm = document.getElementById("review-form");

const submitButton = reviewForm.querySelector(
    'button[type="submit"]'
);

if (getCurrentUser() && reviewForm.dataset.movieId) {
    submitButton.disabled = false;
}

reviewForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const movieId = Number(reviewForm.dataset.movieId);

    const rating = document.getElementById("rating").value;

    const comment = document.getElementById("comment").value;

    const success = submitReview(movieId, rating, comment);

    if (success) {
        alert("Review submitted successfully. Waiting for approval.");

        reviewForm.reset();

        window.location.href = "my-reviews.html";
    }
});