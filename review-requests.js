
(function () {
  var service = window.AdminReviews;
  var list = document.getElementById("review-list");

  if (!service || !list || !window.MetroStorage) {
    return;
  }

  var movieSelect = document.getElementById("filter-movie");
  var statusSelect = document.getElementById("filter-status");
  var clearButton = document.getElementById("btn-clear-filters");
  var countLabel = document.getElementById("filter-count");
  var messageBox = document.getElementById("page-message");

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (text !== undefined) {
      node.textContent = text;
    }
    return node;
  }

  function showMessage(text, isError) {
    messageBox.textContent = "";
    var banner = el("div", "admin-alert " + (isError ? "admin-alert-danger" : "admin-alert-success"));
    banner.appendChild(el("span", "", text));
    var close = el("button", "admin-alert-close", "×");
    close.type = "button";
    close.setAttribute("aria-label", "Close message");
    close.addEventListener("click", function () { messageBox.textContent = ""; });
    banner.appendChild(close);
    messageBox.appendChild(banner);
  }

  function fillMovieFilter() {
    var movies = MetroStorage.get("movies") || [];
    movies
      .slice()
      .sort(function (a, b) { return a.title.localeCompare(b.title); })
      .forEach(function (movie) {
        var option = el("option", "", movie.title);
        option.value = movie.id;
        movieSelect.appendChild(option);
      });
  }

  function currentFilters() {
    return { movieId: movieSelect.value, status: statusSelect.value };
  }

  function renderCounts() {
    var counts = service.countByStatus();
    document.getElementById("count-pending").textContent = counts.Pending;
    document.getElementById("count-approved").textContent = counts.Approved;
    document.getElementById("count-rejected").textContent = counts.Rejected;
  }

  function buildCard(row) {
    var review = row.review;
    var card = el("article", "review-card");
    card.id = "review-" + review.id;
    card.dataset.reviewId = review.id;

    var top = el("div", "review-top");
    var titleBox = el("div");
    titleBox.appendChild(el("h3", "", row.movieTitle));
    var sub = row.category ? row.category + " · Review #" + review.id : "Review #" + review.id;
    titleBox.appendChild(el("small", "", sub));
    top.appendChild(titleBox);

    var statusClass = "status-" + (review.status === "Approved" ? "accepted" : review.status.toLowerCase());
    top.appendChild(el("span", "status " + statusClass, review.status));
    card.appendChild(top);

    var meta = el("div", "review-meta");
    var by = el("span", "", "By ");
    by.appendChild(el("strong", "", row.username));
    meta.appendChild(by);
    var stars = el("span", "stars", service.starsText(review.rating) + " (" + review.rating + "/5)");
    stars.setAttribute("aria-label", "Rating " + review.rating + " out of 5");
    meta.appendChild(stars);
    meta.appendChild(el("span", "", service.formatDate(review.reviewDate)));
    card.appendChild(meta);

    card.appendChild(el("p", "review-text", "“" + review.comment + "”"));

    if (review.status === "Rejected" && review.rejectionMessage) {
      var reason = el("p", "review-text");
      reason.appendChild(el("strong", "", "Rejection message: "));
      reason.appendChild(document.createTextNode(review.rejectionMessage));
      card.appendChild(reason);
    }

    if (review.status === "Pending") {
      card.appendChild(buildActions(review));
      card.appendChild(buildRejectForm(review));
    }

    return card;
  }

  function buildActions(review) {
    var actions = el("div", "review-actions");

    var accept = el("button", "btn btn-primary btn-sm", "Accept");
    accept.type = "button";
    accept.dataset.action = "accept";
    accept.dataset.id = review.id;

    var reject = el("button", "btn btn-danger btn-sm", "Reject");
    reject.type = "button";
    reject.dataset.action = "show-reject";
    reject.dataset.id = review.id;

    actions.appendChild(accept);
    actions.appendChild(reject);
    return actions;
  }

  function buildRejectForm(review) {
    var form = el("form", "reject-inline admin-form");
    form.hidden = true;
    form.noValidate = false;
    form.dataset.id = review.id;

    var group = el("div", "form-group");
    var label = el("label", "", "Rejection message ");
    label.setAttribute("for", "reject-msg-" + review.id);
    label.appendChild(el("span", "required-star", "*"));
    group.appendChild(label);

    var area = document.createElement("textarea");
    area.id = "reject-msg-" + review.id;
    area.name = "rejection_message";
    area.rows = 3;
    area.minLength = service.MIN_REJECT;
    area.maxLength = service.MAX_REJECT;
    area.placeholder = "Explain to the user why this review was rejected...";
    group.appendChild(area);
    group.appendChild(el("span", "form-hint",
      "Required. " + service.MIN_REJECT + " to " + service.MAX_REJECT + " characters. The user sees this in My Reviews."));
    form.appendChild(group);

    var buttons = el("div", "form-actions");
    var confirm = el("button", "btn btn-danger btn-sm", "Confirm Rejection");
    confirm.type = "submit";
    var cancel = el("button", "btn btn-secondary btn-sm", "Cancel");
    cancel.type = "button";
    cancel.dataset.action = "hide-reject";
    cancel.dataset.id = review.id;
    buttons.appendChild(confirm);
    buttons.appendChild(cancel);
    form.appendChild(buttons);

    return form;
  }

  function render() {
    renderCounts();

    var allRows = service.getAllRows();
    var rows = service.filterRows(allRows, currentFilters());

    list.textContent = "";

    countLabel.textContent = "Showing " + rows.length + " of " + allRows.length + " review" + (allRows.length === 1 ? "" : "s");

    if (rows.length === 0) {
      var filtering = currentFilters().movieId !== "" || currentFilters().status !== "";
      var empty = el("p", "select-message",
        allRows.length === 0
          ? "No reviews have been submitted yet."
          : (filtering ? "No reviews match your filters." : "No reviews to show."));
      list.appendChild(empty);
      return;
    }

    rows.forEach(function (row) {
      list.appendChild(buildCard(row));
    });
  }

  function openRejectBox(card) {
    var form = card.querySelector(".reject-inline");
    var area = form.querySelector("textarea");
    form.hidden = false;
    area.required = true; 
    area.focus();
  }

  function closeRejectBox(card) {
    var form = card.querySelector(".reject-inline");
    var area = form.querySelector("textarea");
    area.required = false;
    area.value = "";
    form.hidden = true;
  }
list.addEventListener("click", function (event) {
    var button = event.target.closest("button[data-action]");
    if (!button) {
      return;
    }
    var card = button.closest(".review-card");
    var action = button.dataset.action;

    if (action === "accept") {
      var result = service.approveReview(button.dataset.id);
      showMessage(result.message, !result.ok);
      render(); 
    } else if (action === "show-reject") {
      openRejectBox(card);
    } else if (action === "hide-reject") {
      closeRejectBox(card);
    }
  });

  list.addEventListener("submit", function (event) {
    var form = event.target.closest("form.reject-inline");
    if (!form) {
      return;
    }
    event.preventDefault();

    var result = service.rejectReview(form.dataset.id, form.querySelector("textarea").value);
    showMessage(result.message, !result.ok);
    if (result.ok) {
      render();
    }
  });

  movieSelect.addEventListener("change", render);
  statusSelect.addEventListener("change", render);

  clearButton.addEventListener("click", function () {
    movieSelect.value = "";
    statusSelect.value = "";
    render();
  });

  fillMovieFilter();
  render();

  if (window.location.hash) {
    var target = document.getElementById(window.location.hash.slice(1));
    if (target && target.classList.contains("review-card")) {
      target.classList.add("is-target");
      target.scrollIntoView({ block: "center" });
    }
  }
})();
