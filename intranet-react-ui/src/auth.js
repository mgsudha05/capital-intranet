const KEY = "intranet_user";

export function saveUser(user) {
  localStorage.setItem(KEY, JSON.stringify(user));
}

export function getUser() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "null");
  } catch {
    return null;
  }
}

export function logout() {
 localStorage.removeItem(KEY);
 localStorage.removeItem("token");
  //localStorage.removeItem("user");
}