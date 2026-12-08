const MESSAGES: Record<string, string> = {
  invalid_credentials: "Wrong email or password.",
  invalid_invite: "This invite code is not valid or was already used.",
  email_taken: "An account with this email already exists.",
  slug_taken: "That address is taken.",
  invalid_slug: "Address must be 3-32 characters: lowercase letters, digits and inner hyphens.",
  too_many_demos: "Too many demos from your network. Try again in an hour.",
  captcha_failed: "Verification failed. Please try again.",
  too_many_publishes: "You've published a lot in the last hour. Try again a bit later.",
  invalid_site: "This site has problems that block publishing.",
  publish_failed: "Publishing failed. Your live site wasn't changed. Please try again.",
  document_too_large: "This site is too big to save. Remove some content and try again.",
  conflict: "This site was changed in another tab or on another device.",
};

// `overrides` lets a form give its own wording for generic codes (e.g. invalid_request).
export function errorMessage(code: string, overrides?: Record<string, string>): string {
  return overrides?.[code] ?? MESSAGES[code] ?? "Something went wrong. Please try again.";
}
