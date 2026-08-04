// Client-side validation mirrors the server rules for fast feedback,
// but the server always re-validates — never trust the client alone.
const USERNAME_REGEX = /^[a-zA-Z][a-zA-Z0-9_]{2,19}$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9])[^\s]{8,128}$/;

const form = document.getElementById("login-form");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const usernameError = document.getElementById("username-error");
const passwordError = document.getElementById("password-error");
const formStatus = document.getElementById("form-status");
const submitBtn = document.getElementById("submit-btn");

function validateUsername() {
  const value = usernameInput.value.trim();
  if (!USERNAME_REGEX.test(value)) {
    usernameError.textContent =
      "Username must start with a letter and be 3-20 characters (letters, numbers, underscores).";
    usernameInput.classList.add("invalid");
    return false;
  }
  usernameError.textContent = "";
  usernameInput.classList.remove("invalid");
  return true;
}

function validatePassword() {
  const value = passwordInput.value;
  if (!PASSWORD_REGEX.test(value)) {
    passwordError.textContent =
      "Password must be 8+ characters with uppercase, lowercase, a number, and a special character.";
    passwordInput.classList.add("invalid");
    return false;
  }
  passwordError.textContent = "";
  passwordInput.classList.remove("invalid");
  return true;
}

usernameInput.addEventListener("input", validateUsername);
passwordInput.addEventListener("input", validatePassword);

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  formStatus.textContent = "";
  formStatus.className = "status";

  const usernameValid = validateUsername();
  const passwordValid = validatePassword();
  if (!usernameValid || !passwordValid) {
    return;
  }

  submitBtn.disabled = true;
  try {
    const response = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: usernameInput.value.trim(),
        password: passwordInput.value,
      }),
    });

    const data = await response.json().catch(() => ({}));

    if (response.ok) {
      formStatus.textContent = "Submitted successfully.";
      formStatus.classList.add("success");
      form.reset();
    } else if (response.status === 429) {
      formStatus.textContent = "Too many attempts. Please try again later.";
      formStatus.classList.add("error");
    } else {
      formStatus.textContent =
        (data.errors && data.errors[0]) || "Submission failed. Please check your input.";
      formStatus.classList.add("error");
    }
  } catch (err) {
    formStatus.textContent = "Network error. Please try again.";
    formStatus.classList.add("error");
  } finally {
    submitBtn.disabled = false;
  }
});
