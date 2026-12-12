// Validates and REPLACES req.body / req.query / req.params with the parsed (stripped) result.
export const validate = (schemas) => (req, res, next) => {
  for (const part of ["params", "query", "body"]) {
    if (!schemas[part]) continue;
    const result = schemas[part].safeParse(req[part]);
    if (!result.success) {
      return res.status(400).json({
        message: "Validation failed",
        errors: result.error.issues.map((i) => ({ field: i.path.join("."), message: i.message })),
      });
    }
    // req.query is a getter in Express 5, so define it instead of assigning
    Object.defineProperty(req, part, { value: result.data, writable: true, configurable: true });
  }
  next();
};
