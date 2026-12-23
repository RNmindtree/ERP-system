"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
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

export async function register(prevState, formData) {
  const username = String(formData.get("username") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const values = { username, email };

  if (!username || !email || !password) {
    return { error: "All fields are required.", values };
  }
  if (username.length < 3) {
    return { error: "Username must be at least 3 characters.", values };
  }
  if (password.length < 6) {
    return { error: "Password must be at least 6 characters.", values };
  }
  if (password !== confirm) {
    return { error: "Passwords do not match.", values };
  }

  let token;
  try {
    const res = await fetch(`${API_URL}/api/v1/users/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, email, password }),
      cache: "no-store",
    });
    const data = await res.json();
    if (!res.ok) {
      return { error: data.message || "Registration failed.", values };
    }

    // Account created: log in straight away so the user lands on /users
    const loginRes = await fetch(`${API_URL}/api/v1/users/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });
    const loginData = await loginRes.json();
    token = loginData.token;
  } catch {
    return { error: "Cannot reach the server. Is the backend running?", values };
  }

  if (!token) redirect("/login");
  await saveToken(token);
  redirect("/dashboard");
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
