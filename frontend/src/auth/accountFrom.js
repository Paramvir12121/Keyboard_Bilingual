/** What the server needs to find an account by whatever the user typed: { email } or { username }. */
export const accountFrom = (usernameOrEmail) => {
  const name = usernameOrEmail.trim();
  return name.includes('@') ? { email: name } : { username: name };
};
