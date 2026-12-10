// client/src/utils/tokenStorage.js
// OWNER: Member 1 — shared JWT persistence helpers.
//
// Default: the token lives in sessionStorage, so closing the browser/tab signs
// the user out. "Remember me" opts into localStorage instead.

const TOKEN_KEY = 'token';
const REMEMBER_KEY = 'shareway_remember';
const MODEL_KEY = 'shareway_token_model';
const MODEL_VERSION = 'session-v1';

// One-time upgrade: older builds always saved the token in localStorage.
// Drop those legacy tokens once so users start with the session-only model.
const migrateLegacyToken = () => {
  if (localStorage.getItem(MODEL_KEY) !== MODEL_VERSION) {
    if (!localStorage.getItem(REMEMBER_KEY)) {
      localStorage.removeItem(TOKEN_KEY);
    }
    localStorage.setItem(MODEL_KEY, MODEL_VERSION);
  }
};

migrateLegacyToken();

export const getToken = () =>
  sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY);

export const setToken = (token, remember = false) => {
  clearToken();
  if (remember) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(REMEMBER_KEY, '1');
  } else {
    sessionStorage.setItem(TOKEN_KEY, token);
  }
};

export const clearToken = () => {
  sessionStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REMEMBER_KEY);
};
