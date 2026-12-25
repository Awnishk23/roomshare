// Rules for usernames, passwords and email codes, shared by demo and real mode.
// The server checks the same rules again (supabase/functions/account).
export const CODE_WAIT = 15; // seconds before you can ask for another email code

// keepPassword: an empty password is fine, because the account already has one.
export function accountError({ username, password, keepPassword }) {
  if (!/^[a-z0-9][a-z0-9_.]{2,19}$/.test(username)) {
    return 'Usernames are 3 to 20 characters: letters, numbers, dots and underscores.';
  }
  if (keepPassword && !password) return '';
  if (password.length < 8) return 'Use at least 8 characters for your password.';
  if (password.length > 72) return 'That password is too long. Use up to 72 characters.';
  return '';
}

// "Please wait 12 seconds..." -> 12, anything else -> 0
export const waitSeconds = (message) => Number(/wait (\d+) seconds?/i.exec(message || '')?.[1]) || 0;
