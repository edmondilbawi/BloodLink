/**
 * Represents an operational error that should be communicated to API consumers.
 * Extends the base Error object with an HTTP status code and optional metadata.
 */
export class HttpError extends Error {
  /**
   * @param {number} status - HTTP status code associated with this error.
   * @param {string} message - Human-readable error message.
   * @param {any} [details] - Optional extra context returned to the caller.
   */
  constructor(status, message, details) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.details = details;
  }
}
