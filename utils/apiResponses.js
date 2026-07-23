export const sendApiError = (res, status, error, details) => {
  const payload = { error };
  if (details) payload.details = details;
  return res.status(status).json(payload);
};

export const sendValidationErrors = (res, validation) =>
  sendApiError(res, 400, "Validation failed", validation.array());
