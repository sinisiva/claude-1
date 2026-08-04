const express = require("express");
const fs = require("fs/promises");
const path = require("path");
const { body, validationResult } = require("express-validator");
const rateLimit = require("express-rate-limit");

const router = express.Router();

const DATA_DIR = path.join(__dirname, "..", "data");
const DATA_FILE = path.join(DATA_DIR, "submissions.txt");

// Throttle this endpoint specifically: it's the one that does writes and is
// the natural target for credential-stuffing / brute-force attempts.
const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { errors: ["Too many attempts. Please try again later."] },
});

// Same rules as the client, but this is the copy that actually matters.
const validators = [
  body("username")
    .trim()
    .isLength({ min: 3, max: 20 })
    .withMessage("Username must be 3-20 characters.")
    .bail()
    .matches(/^[a-zA-Z][a-zA-Z0-9_]*$/)
    .withMessage("Username must start with a letter and contain only letters, numbers, and underscores."),
  body("password")
    .isLength({ min: 8, max: 128 })
    .withMessage("Password must be 8-128 characters.")
    .bail()
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).+$/)
    .withMessage("Password must include an uppercase letter, a lowercase letter, a number, and a special character.")
    .bail()
    .not()
    .matches(/\s/)
    .withMessage("Password must not contain whitespace."),
];

async function ensureDataFile() {
  await fs.mkdir(DATA_DIR, { recursive: true, mode: 0o700 });
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, "", { mode: 0o600 });
  }
}

async function usernameExists(username) {
  await ensureDataFile();
  const contents = await fs.readFile(DATA_FILE, "utf8");
  return contents
    .split("\n")
    .filter(Boolean)
    .some((line) => {
      try {
        return JSON.parse(line).username === username;
      } catch {
        return false;
      }
    });
}

router.post("/register", registerLimiter, validators, async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array().map((e) => e.msg) });
    }

    const { username, password } = req.body;

    if (await usernameExists(username)) {
      return res.status(409).json({ errors: ["Username is already taken."] });
    }

    // NOTE: stored in plaintext for this prototype phase only, per explicit
    // request. Do not carry this pattern into production — hash passwords
    // (e.g. bcrypt/argon2) and use a real datastore before going further.
    const record = {
      username,
      password,
      submittedAt: new Date().toISOString(),
    };
    await fs.appendFile(DATA_FILE, JSON.stringify(record) + "\n", { mode: 0o600 });

    console.log(`[register] accepted submission for username="${username}"`);
    return res.status(201).json({ message: "Submitted successfully." });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
