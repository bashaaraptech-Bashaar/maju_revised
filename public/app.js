// Small browser-side features used by the HTML pages.

// Show or hide a password when its button is clicked.
document.querySelectorAll("[data-toggle-password]").forEach(function (button) {
  button.addEventListener("click", function () {
    const inputId = button.getAttribute("data-toggle-password");
    const passwordInput = document.getElementById(inputId);

    if (passwordInput.type === "password") {
      passwordInput.type = "text";
      button.textContent = "Hide";
      button.setAttribute("aria-pressed", "true");
    } else {
      passwordInput.type = "password";
      button.textContent = "Show";
      button.setAttribute("aria-pressed", "false");
    }
  });
});
