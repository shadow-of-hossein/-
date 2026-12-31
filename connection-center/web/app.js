const FLOOT_LOGIN_URL = "https://serverapi88886.floot.app/login";

const form = document.getElementById("email-entry");
const emailInput = document.getElementById("account-email");
const errorMessage = document.getElementById("email-error");
const continueButton = document.getElementById("continue-to-floot");

function showError(message) {
  errorMessage.textContent = message;
  emailInput.setAttribute("aria-invalid", "true");
}

function clearError() {
  errorMessage.textContent = "";
  emailInput.removeAttribute("aria-invalid");
}

emailInput.addEventListener("input", clearError);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const email = emailInput.value.trim().toLowerCase();

  if (!email || !emailInput.validity.valid) {
    showError("یک ایمیل معتبر وارد کن.");
    emailInput.focus();
    return;
  }

  clearError();
  continueButton.disabled = true;
  continueButton.textContent = "در حال انتقال به Floot…";

  const url = new URL(FLOOT_LOGIN_URL);
  url.hash = new URLSearchParams({ email }).toString();
  window.location.assign(url.toString());
});
