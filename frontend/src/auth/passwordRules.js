// Signup checks these before sending; Cognito always checks its own rules as well
export const PASSWORD_RULES = 'At least 8 characters, with an uppercase letter, a lowercase letter and a number.';

export const isValidPassword = (password) => /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(password);

export const PASSWORD_ERROR = 'Password must be at least 8 characters, including one uppercase letter, one lowercase letter, and one number.';
