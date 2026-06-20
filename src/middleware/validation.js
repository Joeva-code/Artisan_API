const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

export const isValidUuid = (value) =>
  typeof value === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

export const isValidDate = (value) => {
  const date = new Date(value);
  return !Number.isNaN(date.getTime());
};

export const validate = (schema) => (req, res, next) => {
  const errors = [];
  const sources = {
    body: req.body,
    params: req.params,
    query: req.query
  };

  for (const [sourceName, rules] of Object.entries(schema)) {
    const source = sources[sourceName] || {};

    for (const rule of rules) {
      const value = source[rule.field];
      const label = rule.label || rule.field;
      const isMissing = value === undefined || value === null || value === '';

      if (rule.required && isMissing) {
        errors.push(`${label} is required`);
        continue;
      }

      if (isMissing) continue;

      if (rule.type === 'string' && typeof value !== 'string') {
        errors.push(`${label} must be a string`);
        continue;
      }

      if (rule.type === 'number' && Number.isNaN(Number(value))) {
        errors.push(`${label} must be a number`);
        continue;
      }

      if (rule.type === 'boolean' && typeof value !== 'boolean') {
        errors.push(`${label} must be a boolean`);
        continue;
      }

      if (rule.uuid && !isValidUuid(value)) {
        errors.push(`${label} must be a valid UUID`);
      }

      if (rule.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        errors.push(`${label} must be a valid email address`);
      }

      if (rule.date && !isValidDate(value)) {
        errors.push(`${label} must be a valid date`);
      }

      if (rule.minLength && String(value).length < rule.minLength) {
        errors.push(`${label} must be at least ${rule.minLength} characters long`);
      }

      if (rule.maxLength && String(value).length > rule.maxLength) {
        errors.push(`${label} must be at most ${rule.maxLength} characters long`);
      }

      if (rule.min !== undefined && Number(value) < rule.min) {
        errors.push(`${label} must be at least ${rule.min}`);
      }

      if (rule.max !== undefined && Number(value) > rule.max) {
        errors.push(`${label} must be at most ${rule.max}`);
      }

      if (rule.enum && !rule.enum.includes(value)) {
        errors.push(`${label} must be one of: ${rule.enum.join(', ')}`);
      }

      if (rule.custom) {
        const customError = rule.custom(value, source);
        if (customError) errors.push(customError);
      }
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  if (!isPlainObject(req.body)) req.body = {};
  next();
};
