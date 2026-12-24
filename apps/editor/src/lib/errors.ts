const UPLOAD_FAILED = "The upload failed. Your live site wasn't changed. Please try again.";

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
  // Uploaded sites: read in the browser (CollectError) or refused by the API.
  no_index: "There's no index.html at the top of the upload.",
  too_many_files: "Too many files: the limit is 2,000.",
  too_large: "This upload is over 50 MB.",
  // From the API, which names no file; the upload page adds the path for a file it read itself.
  file_too_large: "A file is over 25 MB.",
  bad_zip: "This .zip can't be read.",
  empty: "There are no files to upload.",
  upload_too_large: "This upload is over 50 MB.",
  missing_index: "There's no index.html at the top of the upload.",
  duplicate_path: "Two files in the upload have the same name.",
  upload_failed: UPLOAD_FAILED,
  upload_site: "This is an uploaded site. Upload a new version instead.",
  upload_site_limit: "You can have up to 10 uploaded sites.",
};

/** `file_too_large` for a file the browser read: names the file. */
export const fileTooLargeMessage = (path: string): string => `A file is over 25 MB: ${path}.`;

// `overrides` lets a form give its own wording for generic codes (e.g. invalid_request).
export function errorMessage(code: string, overrides?: Record<string, string>): string {
  return overrides?.[code] ?? MESSAGES[code] ?? "Something went wrong. Please try again.";
}
