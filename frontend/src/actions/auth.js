"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { API_URL, TOKEN_COOKIE } from "@/lib/auth";

export async function login(prevState, formData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Please enter your email and password.", email };
  }

  let data;
  try {
    const res = await fetch(`${API_URL}/api/v1/users/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });
    data = await res.json();
    if (!res.ok || !data.token) {
      return { error: data.message || "Login failed.", email };
    }
  } catch {
    return { error: "Cannot reach the server. Is the backend running?", email };
  }

  await saveToken(data.token);
  redirect("/dashboard");
}

// Users page: a logged-in user adds an account for a colleague (you stay logged in as yourself)
export async function addUser(prevState, formData) {
  const username = String(formData.get("username") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const role = formData.get("role") === "admin" ? "admin" : "user";
  const values = { username, email, role };

  if (!username || !email || !password) {
    return { error: "All fields are required.", values };
  }
  if (username.length < 3 || username.length > 20) {
    return { error: "Username must be 3 to 20 characters.", values };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Please enter a valid email address.", values };
  }
  if (password.length < 6) {
    return { error: "Password must be at least 6 characters.", values };
  }
  if (password !== confirm) {
    return { error: "Passwords do not match.", values };
  }

  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  if (!token) redirect("/login");

  let res;
  try {
    res = await fetch(`${API_URL}/api/v1/users/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ username, email, password, role }),
      cache: "no-store",
    });
  } catch {
    return { error: "Cannot reach the server. Is the backend running?", values };
  }
  if (res.status === 401) redirect("/login");

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { error: data.message || "Could not add the user.", values };
  }

  refresh();
  return { error: null, success: true, added: { username: data.user?.username ?? username, email, role }, savedAt: Date.now() };
}

// Users page (admins): make someone an admin or a normal user
export async function setRole(prevState, formData) {
  const userId = String(formData.get("userId") ?? "");
  const role = String(formData.get("role") ?? "");
  if (!/^[a-f0-9]{24}$/i.test(userId) || !["admin", "user"].includes(role)) {
    return { error: "Something went wrong: reload the page and try again." };
  }

  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  if (!token) redirect("/login");

  let res;
  try {
    res = await fetch(`${API_URL}/api/v1/users/${userId}/role`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ role }),
      cache: "no-store",
    });
  } catch {
    return { error: "Cannot reach the server. Is the backend running?" };
  }
  if (res.status === 401) redirect("/login");

  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { error: data.message || "Could not change the role." };

  refresh();
  return { error: null, success: true, message: data.message, savedAt: Date.now() };
}

// Users page: change a password. currentPassword is only sent (and needed) for your own account.
export async function changePassword(prevState, formData) {
  const userId = String(formData.get("userId") ?? "");
  const isSelf = formData.get("isSelf") === "1";
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (!/^[a-f0-9]{24}$/i.test(userId)) return { error: "Something went wrong: reload the page and try again." };
  if (isSelf && !currentPassword) return { error: "Please enter your current password." };
  if (newPassword.length < 6) return { error: "New password must be at least 6 characters." };
  if (newPassword !== confirm) return { error: "The new passwords do not match." };

  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  if (!token) redirect("/login");

  let res;
  try {
    res = await fetch(`${API_URL}/api/v1/users/${userId}/password`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(isSelf ? { currentPassword, newPassword } : { newPassword }),
      cache: "no-store",
    });
  } catch {
    return { error: "Cannot reach the server. Is the backend running?" };
  }
  if (res.status === 401) redirect("/login");

  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { error: data.message || "Could not change the password." };
  return { error: null, success: true, message: data.message, savedAt: Date.now() };
}

async function saveToken(token) {
  (await cookies()).set(TOKEN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24, // 1 day, same as the backend token
  });
}

export async function logout() {
  (await cookies()).delete(TOKEN_COOKIE);
  redirect("/login");
}
