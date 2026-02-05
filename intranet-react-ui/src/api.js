const API_BASE = import.meta.env.VITE_API_BASE || "http://127.0.0.1:8000";
const BASE = `${API_BASE}/api/v1`;


async function handle(res) {
  // Try to parse JSON always
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const msg = data?.detail || data?.message || "Request failed";
    throw new Error(msg);
  }
  return data;
}

export async function registerUser(payload) {
  const res = await fetch(`${BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const msg = await parseError(res, `Register failed (${res.status})`);
    throw new Error(res.status === 409 ? "User already exists. Please login." : msg);
  }
  return await res.json();

}
async function parseError(res, fallback) {
  try {
    const data = await res.json();
    if (typeof data === "string") return data;
    return data?.detail || data?.message || fallback;
  } catch {
    return fallback;
  }
}
// export async function loginUser(payload) {
//   const res = await fetch(`${API_BASE}/api/v1/auth/login`, {
//     method: "POST",
//     headers: { "Content-Type": "application/json" },
//     body: JSON.stringify(payload),
//   });
//   if (!res.ok) {
//     const msg = await parseError(res, `Login failed (${res.status})`);
//     throw new Error(msg);
//   }
//   return await res.json(); // expect { user, access_token } or similar
// }
// //return handle(res);


 export async function loginUser(payload) {
  const res = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const msg = await parseError(res, `Login failed (${res.status})`);
    throw new Error(msg);
  }
  return await res.json();
}
