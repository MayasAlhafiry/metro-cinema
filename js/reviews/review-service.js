function getCurrentUser() {
    const session = JSON.parse(
        sessionStorage.getItem("metroCinema:session")
    );

    if (!session || session.role !== "user") {
        return null;
    }

    return MetroStorage.get("users", session.id);
}

function getUserReviews(userId) {
    return MetroStorage.find("reviews", function (review) {
        return review.userId === userId;
    });
}

function getExistingReview(userId, movieId) {
    return MetroStorage.find("reviews", function (review) {
        return review.userId === userId &&
               review.movieId === movieId;
    })[0];
}
function submitReview(movieId, rating, comment) {
    const user = getCurrentUser();

    if (!user || user.role !== "user") {
        alert("You must login as a user.");
        return false;
    }

    const movie = MetroStorage.get("movies", movieId);

    if (!movie) {
        alert("Movie not found.");
        return false;
    }

    rating = Number(rating);
    comment = comment.trim();

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        alert("Rating must be between 1 and 5.");
        return false;
    }

    if (comment.length < 10 || comment.length > 500) {
        alert("Review must be between 10 and 500 characters.");
        return false;
    }

    const existingReview = getExistingReview(user.id, movieId);

    if (existingReview) {
        alert("You have already reviewed this movie. Check My Reviews.");
        return false;
    }

    MetroStorage.add("reviews", {
        userId: user.id,
        movieId: movie.id,
        rating: rating,
        comment: comment,
        reviewDate: new Date().toISOString(),
        status: "Pending",
        rejectionMessage: ""
    });

    return true;
}
function updateReview(reviewId, rating, comment) {
    const user = getCurrentUser();
    const review = MetroStorage.get("reviews", reviewId);

    if (!user || !review || review.userId !== user.id) {
        alert("You cannot edit this review.");
        return false;
    }

    rating = Number(rating);
    comment = comment.trim();

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        alert("Rating must be between 1 and 5.");
        return false;
    }

    if (comment.length < 10 || comment.length > 500) {
        alert("Review must be between 10 and 500 characters.");
        return false;
    }

    MetroStorage.update("reviews", reviewId, {
        rating: rating,
        comment: comment,
        status: "Pending",
        rejectionMessage: "",
        reviewDate: new Date().toISOString()
    });

    return true;
}

function deleteReview(reviewId, cancelOnly = false) {
    const user = getCurrentUser();
    const review = MetroStorage.get("reviews", reviewId);

    if (!user || !review || review.userId !== user.id) {
        alert("You cannot delete this review.");
        return false;
    }

    if (cancelOnly && review.status !== "Pending") {
        alert("Only pending requests can be cancelled.");
        return false;
    }

    const deleted = MetroStorage.delete("reviews", reviewId);

    if (!deleted) {
        alert("Failed to delete review.");
        return false;
    }

    return true;
}