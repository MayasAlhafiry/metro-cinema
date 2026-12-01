
(function () {
  var service = window.AdminReviews;
  var container = document.getElementById("reject-container");

  if (!service || !container || !window.MetroStorage) {
    return;
  }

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

  function showNotice(text) {
    container.textContent = "";
    var box = el("p", "select-message", text + " ");
    var back = el("a", "", "Back to Review Requests");
    back.href = "review-requests.html";
    box.appendChild(back);
    container.appendChild(box);
  }

  var reviewId = new URLSearchParams(window.location.search).get("id");

  if (!reviewId) {
    showNotice("Select a review to reject.");
    return;
  }

  var row = service.getAllRows().find(function (r) {
    return String(r.review.id) === String(reviewId);
  });

  if (!row) {
    showNotice("Review #" + reviewId + " was not found.");
    return;
  }

  if (row.review.status !== "Pending") {
    showNotice("Review #" + row.review.id + " is already " + row.review.status.toLowerCase() + ", so it cannot be rejected.");
    return;
  }

  container.textContent = "";
  var section = el("section", "admin-card admin-form");

  var banner = el("div", "editing-banner");
  var bannerText = el("span", "", "Rejecting review ");
  bannerText.appendChild(el("strong", "", "#" + row.review.id));
  banner.appendChild(bannerText);
  banner.appendChild(el("span", "status status-pending", "Pending"));
  section.appendChild(banner);

  var card = el("div", "review-card review-card-plain");
  var top = el("div", "review-top");
  var titleBox = el("div");
  titleBox.appendChild(el("h3", "", row.movieTitle));
  titleBox.appendChild(el("small", "", (row.category ? row.category + " · " : "") + "Review #" + row.review.id));
  top.appendChild(titleBox);
  card.appendChild(top);

  var meta = el("div", "review-meta");
  var by = el("span", "", "By ");
  by.appendChild(el("strong", "", row.username));
  meta.appendChild(by);
  meta.appendChild(el("span", "stars", service.starsText(row.review.rating) + " (" + row.review.rating + "/5)"));
  meta.appendChild(el("span", "", service.formatDate(row.review.reviewDate)));
  card.appendChild(meta);
  card.appendChild(el("p", "review-text", "“" + row.review.comment + "”"));
  section.appendChild(card);

  var form = el("form");
  var group = el("div", "form-group");
  var label = el("label", "", "Rejection message ");
  label.setAttribute("for", "rejection-message");
  label.appendChild(el("span", "required-star", "*"));
  group.appendChild(label);

  var area = document.createElement("textarea");
  area.id = "rejection-message";
  area.name = "rejection_message";
  area.rows = 5;
  area.required = true;
  area.minLength = service.MIN_REJECT;
  area.maxLength = service.MAX_REJECT;
  area.placeholder = "Explain to the user why this review was rejected...";
  group.appendChild(area);
  group.appendChild(el("span", "form-hint",
    "Required. Between " + service.MIN_REJECT + " and " + service.MAX_REJECT + " characters. The user will see this message in My Reviews."));
  var errorLine = el("span", "form-hint");
  errorLine.style.color = "#ff8595";
  errorLine.setAttribute("role", "alert");
  group.appendChild(errorLine);
  form.appendChild(group);

  var actions = el("div", "form-actions");
  var confirm = el("button", "btn btn-danger", "Confirm Rejection");
  confirm.type = "submit";
  var cancel = el("a", "btn btn-secondary", "Cancel and Go Back");
  cancel.href = "review-requests.html";
  actions.appendChild(confirm);
  actions.appendChild(cancel);
  form.appendChild(actions);
  section.appendChild(form);
  container.appendChild(section);

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var result = service.rejectReview(row.review.id, area.value);
    if (!result.ok) {
      errorLine.textContent = result.message;
      return;
    }
    window.location.href = "review-requests.html#review-" + row.review.id;
  });
})();
