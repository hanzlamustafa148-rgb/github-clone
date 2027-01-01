const KEY = "codevault_session";

export const getSession = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
};
export const setSession = (session) => (session ? localStorage.setItem(KEY, JSON.stringify(session)) : localStorage.removeItem(KEY));

export async function api(path, { method = "GET", body } = {}) {
  const session = getSession();
  const res = await fetch("/api" + path, {
    method,
    headers: {
      ...(body && { "Content-Type": "application/json" }),
      ...(session && { Authorization: "Bearer " + session.token }),
    },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && session) {
    setSession(null);
    window.location.hash = "#/login";
  }
  if (!res.ok) throw new Error(data.message || "Something went wrong");
  return data;
}
