"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface User {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  created_at: string;
}

export default function LoginPage() {
  // Step 1: Form input states
  const [emailOrPhone, setEmailOrPhone] = useState("");
  const [password, setPassword] = useState("");

  // Step 2: Response / UI states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [user, setUser] = useState<User | null>(null);

  // Step 3: Submit login form and call backend API
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setUser(null);

    if (!API_URL) {
      setError("NEXT_PUBLIC_API_URL is missing in .env");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email_or_phone: emailOrPhone,
          password: password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const message =
          typeof data?.detail === "string"
            ? data.detail
            : data?.detail?.[0]?.msg || "Login failed";
        setError(message);
        return;
      }

      // Step 4: Save JWT token in localStorage
      localStorage.setItem("zentro_access_token", data.access_token);

      // Step 5: Show success message and user info
      setSuccess(data.message);
      setUser(data.user);
      setPassword("");
    } catch {
      setError("Could not connect to backend server");
    } finally {
      setLoading(false);
    }
  }

  // Step 6: Check saved JWT token with protected /auth/me API
  async function handleCheckSession() {
    setError("");
    setSuccess("");

    if (!API_URL) {
      setError("NEXT_PUBLIC_API_URL is missing in .env");
      return;
    }

    const token = localStorage.getItem("zentro_access_token");
    if (!token) {
      setError("No token found. Please log in first.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/auth/me`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        localStorage.removeItem("zentro_access_token");
        setUser(null);
        setError(typeof data?.detail === "string" ? data.detail : "Session expired");
        return;
      }

      setUser(data);
      setSuccess("Session is valid");
    } catch {
      setError("Could not connect to backend server");
    } finally {
      setLoading(false);
    }
  }

  // Step 7: Logout and remove saved token
  function handleLogout() {
    localStorage.removeItem("zentro_access_token");
    setUser(null);
    setSuccess("Logged out");
    setError("");
  }

  return (
    <main>
      <h1>Login</h1>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="email_or_phone">Email or Phone</label>
          <input
            id="email_or_phone"
            name="email_or_phone"
            type="text"
            value={emailOrPhone}
            onChange={(e) => setEmailOrPhone(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <button type="submit" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>
      </form>

      <div>
        <button type="button" onClick={handleCheckSession} disabled={loading}>
          Check Current User (/auth/me)
        </button>
        <button type="button" onClick={handleLogout} disabled={loading}>
          Logout
        </button>
      </div>

      {error && <p role="alert">{error}</p>}

      {success && <p>{success}</p>}

      {user && (
        <section>
          <p>ID: {user.id}</p>
          <p>Name: {user.full_name}</p>
          <p>Email: {user.email}</p>
          <p>Phone: {user.phone}</p>
        </section>
      )}

      <p>
        Don&apos;t have an account? <Link href="/auth/register">Sign Up</Link>
      </p>
    </main>
  );
}
