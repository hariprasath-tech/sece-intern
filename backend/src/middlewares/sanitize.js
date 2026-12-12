// Blocks NoSQL-operator injection ({"email": {"$gt": ""}}) by rejecting "$" / "." keys.
const hasBadKey = (value, depth = 0) => {
  if (depth > 8 || value === null || typeof value !== "object") return false;
  return Object.entries(value).some(([k, v]) => k.startsWith("$") || k.includes(".") || hasBadKey(v, depth + 1));
};

export const rejectOperatorKeys = (req, res, next) =>
  hasBadKey(req.body) || hasBadKey(req.query) || hasBadKey(req.params)
    ? res.status(400).json({ message: "Invalid characters in request." })
    : next();
