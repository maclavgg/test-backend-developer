/**
 * Base class for all domain errors.
 * The `code` is a stable identifier used by the HTTP error handler to map
 * a domain failure to the correct RFC 9457 problem+json response.
 */
export abstract class DomainError extends Error {
  abstract readonly code: string;
}
