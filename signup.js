

(function () {
  var storage = window.MetroStorage;

  if (!storage) {
    return;
  }

  // Toggle password visibility for password & confirm-password
  document.querySelectorAll(".password-wrap .eye").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var wrap = btn.closest(".password-wrap");
      var input = wrap ? wrap.querySelector("input") : null;
      if (input) {
        input.type = input.type === "password" ? "text" : "password";
      }
    });
  });

  document.querySelectorAll('form[data-auth="signup"]').forEach(function (form) {
    // validate password
    var passwordInput = form.querySelector("#password");
    var confirmInput = form.querySelector("#confirm-password");

    function validatePassword() {
      if(passwordInput.value !== confirmInput.value) {
        confirmInput.setCustomValidity("Passwords do not match")
      } else {
        confirmInput.setCustomValidity("")
      }
    }

    passwordInput.addEventListener("input", validatePassword);
    confirmInput.addEventListener("input", validatePassword);

    // get data from the form
    form.addEventListener("submit", function (event) {
      console.log("Signup clicked");
      event.preventDefault();

      var data = new FormData(form);
      var email = String(data.get("email") || "").trim().toLowerCase();
      var username = String(data.get("username") || "").trim().toLowerCase();
      var password = String(data.get("password") || "");

      // unique email
      var exists = storage.get("users").some(function (u) {
        return u.email.toLowerCase() === email;
      });

      if (exists) {
        alert("An account with this email already exists");
        return;
      }

      // unique username
      var usernameExists = storage.get("users").some(function (u) {
        return u.username.toLowerCase() === username
      });

      if(usernameExists) {
        alert("An account with this username already exists");
        return;
      }

      // role
      var signupRole = String(data.get("role") || "");

      // store tha data to create new account
      var newUser = {
        username: username,
        email: email,
        password: password,
        role: signupRole
      };

      // a new administrator must wait for the Master Admin to approve the account
      if (signupRole === "admin") {
        newUser.adminStatus = "Pending";
      }

      storage.add("users", newUser);

      if (signupRole === "admin") {
        alert("Your administrator account was created. You can log in after the Master Admin approves it.");
      }

      window.location.href = "login.html";
    });
  });
})();
