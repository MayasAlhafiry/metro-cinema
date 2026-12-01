

(function () {
  var SESSION_KEY = "metroCinema:session";

  // Toggle password visibility
  document.querySelectorAll(".password-wrap .eye").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var wrap = btn.closest(".password-wrap");
      var input = wrap ? wrap.querySelector("input") : null;
      if (input) {
        input.type = input.type === "password" ? "text" : "password";
      }
    });
  });

  var loginForm = document.querySelector('form[data-auth="login"]');

  if (!loginForm || !window.MetroStorage) {
    return;
  }

  loginForm.addEventListener("submit", function (event) {
    event.preventDefault();

    var data = new FormData(loginForm);
    var username = String(data.get("username") || "").trim().toLowerCase();
    var password = String(data.get("password") || "");

    var user = window.MetroStorage.get("users").find(function (u) {
      return u.username.toLowerCase() === username && u.password === password;
    });

    if (!user) {
      alert("Invalid username or password");
      return;
    }

    // administrators can only log in once the Master Admin approved the account
    if (user.role === "admin" && user.adminStatus === "Pending") {
      alert("Your administrator account is waiting for Master Admin approval.");
      return;
    }
    if (user.role === "admin" && user.adminStatus === "Rejected") {
      alert("Your administrator account request was rejected by the Master Admin.");
      return;
    }

    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ id: user.id, username: user.username, role: user.role })
    );

    window.location.href = user.role === "admin" ? "admin-dashboard.html" : "movies.html";
  });
})();
