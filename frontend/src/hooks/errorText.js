/** Why a request failed, in words for the user. `fallback` is for when the server gave no reason. */
export const errorText = (error, fallback = 'Something went wrong. Please try again.') => {
  if (!error?.isAxiosError) return fallback; // a mistake in our code, not a failed request
  if (!error.response) {
    return navigator.onLine
      ? "We couldn't reach the server. Check your connection and try again."
      : "You're offline. Connect to the internet and try again.";
  }
  // Behind a proxy, these can come with an HTML page instead of a message
  if (error.response.status >= 500) return 'Something went wrong on our side. Please try again in a few minutes.';
  const message = error.response.data?.message;
  return typeof message === 'string' && message ? message : fallback;
};
