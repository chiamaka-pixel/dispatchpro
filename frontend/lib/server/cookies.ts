// Names and lifetimes of the login cookies.
// They match the token lifetimes in the backend (30 minutes and 7 days).

export const ACCESS_COOKIE = "dp_access";
export const REFRESH_COOKIE = "dp_refresh";

export const ACCESS_MAX_AGE = 60 * 30;
export const REFRESH_MAX_AGE = 60 * 60 * 24 * 7;