async function call(url, body, token) {
  const res = await fetch('/api' + url, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Could not reach the server');
  return data;
}
export const login = body => call('/login', body);
export const register = body => call('/register', body);
export const me = token => call('/me', null, token);
export const usernameFree = name => call('/username/' + encodeURIComponent(name));
