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

export default function RegisterPage() {
  // Step 1: Form input states
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  // Step 2: Response / UI states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [user, setUser] = useState<User | null>(null);

  // Step 3: Submit form and call backend API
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
      const response = await fetch(`${API_URL}/auth/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          full_name: fullName,
          email: email,
          phone: phone,
          password: password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const message =
          typeof data?.detail === "string"
            ? data.detail
            : data?.detail?.[0]?.msg || "Sign up failed";
        setError(message);
        return;
      }

      // Step 4: Save JWT token in localStorage
      localStorage.setItem("zentro_access_token", data.access_token);

      // Step 5: Show success message and user info
      setSuccess(data.message);
      setUser(data.user);
      setFullName("");
      setEmail("");
      setPhone("");
      setPassword("");
    } catch {
      setError("Could not connect to backend server");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <h1>Sign Up</h1>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="full_name">Full Name</label>
          <input
            id="full_name"
            name="full_name"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            maxLength={100}
            required
          />
        </div>

        <div>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={255}
            required
          />
        </div>

        <div>
          <label htmlFor="phone">Phone</label>
          <input
            id="phone"
            name="phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            maxLength={15}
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
            minLength={6}
            required
          />
        </div>

        <button type="submit" disabled={loading}>
          {loading ? "Signing up..." : "Sign Up"}
        </button>
      </form>

      {error && <p role="alert">{error}</p>}

      {success && user && (
        <section>
          <p>{success}</p>
          <p>ID: {user.id}</p>
          <p>Name: {user.full_name}</p>
          <p>Email: {user.email}</p>
          <p>Phone: {user.phone}</p>
        </section>
      )}

      <p>
        Already have an account? <Link href="/auth/login">Login</Link>
      </p>
    </main>
  );
}
