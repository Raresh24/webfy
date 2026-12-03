const MESSAGES: Record<string, string> = {
  invalid_credentials: "Wrong email or password.",
  invalid_invite: "This invite code is not valid or was already used.",
  email_taken: "An account with this email already exists.",
  slug_taken: "That address is taken.",
  too_many_demos: "Too many demos from your network. Try again in an hour.",
};

export function errorMessage(code: string): string {
  return MESSAGES[code] ?? "Something went wrong. Please try again.";
}
