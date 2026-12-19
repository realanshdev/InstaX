import React, { useState } from "react";
import { Camera, BadgeCheck, X } from "lucide-react";
export function Logo() {
  return (
    <span className="logo flex items-center gap-2.5">
      <i className="brandIcon">
        <Camera size={23} strokeWidth={2.3} />
      </i>
      InstaX
    </span>
  );
}
export function Face({ u, size = 42, ring = false, seen = false }) {
  return (
    <span
      style={{ width: size, height: size }}
      className={"face " + (ring ? (seen ? "seen" : "ringed") : "")}
    >
      {u.photo ? (
        <img src={u.photo} alt="" />
      ) : (
        <b>{u.username[0].toUpperCase()}</b>
      )}
    </span>
  );
}
export function Name({ u }) {
  return (
    <strong className="inline-flex items-center gap-1 min-w-0">
      <span className="truncate">{u.username}</span>
      {u.verified && (
        <BadgeCheck
          className="shrink-0"
          size={16}
          color="white"
          fill="#2498ef"
        />
      )}
    </strong>
  );
}
export function Box({ title, close, children }) {
  return (
    <div
      className="shade"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div role="dialog" aria-label={title} className="box">
        <div className="flex items-center justify-between border-b px-5 py-4 sticky top-0 panel z-10">
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
export function Access({ login, register, busy }) {
  const [join, J] = useState(false);
  return (
    <main className="min-h-screen grid place-items-center p-6">
      <section className="auth panel">
        <Logo />
        <h1 className="mt-8 mb-5">
          {join ? "Create account" : "Welcome back"}
        </h1>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            (join ? register : login)(
              Object.fromEntries(new FormData(e.target)),
            );
          }}
        >
          {join && (
            <input
              className="field"
              name="username"
              required
              placeholder="Username"
              maxLength="40"
            />
          )}
          <input
            className="field"
            required
            type="email"
            name="email"
            placeholder="Email"
          />
          <input
            className="field"
            type="password"
            required
            minLength={join ? 8 : 1}
            name="password"
            placeholder="Password"
          />
          <button disabled={busy} className="pink">
            {join ? "Create account" : "Log in"}
          </button>
        </form>
        <button className="accent my-5" onClick={() => J(!join)}>
          {join ? "Already registered? Log in" : "New to InstaX? Sign up"}
        </button>
      </section>
    </main>
  );
}
