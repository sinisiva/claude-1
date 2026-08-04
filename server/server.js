const path = require("path");
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");

const registerRouter = require("./routes/register");

const app = express();
const PORT = process.env.PORT || 3000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || `http://localhost:${PORT}`;

app.disable("x-powered-by");
app.use(helmet());
app.use(
  cors({
    origin: CORS_ORIGIN,
    methods: ["GET", "POST"],
  })
);

// Small body limit: this API only ever expects a short username/password pair.
app.use(express.json({ limit: "10kb" }));

app.use(express.static(path.join(__dirname, "..", "public")));

app.use("/api", registerRouter);

// Malformed JSON, oversized bodies, etc. land here via express.json().
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed" || err.type === "entity.too.large") {
    return res.status(400).json({ errors: ["Invalid request body."] });
  }
  console.error(err);
  return res.status(500).json({ errors: ["Something went wrong."] });
});

app.use((req, res) => {
  res.status(404).json({ errors: ["Not found."] });
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
