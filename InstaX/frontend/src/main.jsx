import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  Search,
  Compass,
  Clapperboard,
  Send,
  Heart,
  Bookmark,
  Menu,
  LogOut,
  Moon,
  Sun,
  UserRound,
  Camera,
  ArrowLeft,
  X,
  RefreshCw,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
import { api } from "./api";
import { Logo, Face, Name, Access, Box } from "./ui";

const accountKey = "instax-account";
const pages = {
  Home: House,
  Search,
  Explore: Compass,
  Reels: Clapperboard,
  Messages: Send,
  Notifications: Heart,
  Saved: Bookmark,
  Profile: UserRound,
};
const unavailable = {
  Reels: "Video sharing",
  Messages: "Messaging",
  Notifications: "Activity notifications",
  Saved: "Saved posts",
};
function App() {
  const [me, setMe] = useState(null),
    [people, setPeople] = useState([]),
    [page, setPage] = useState("Home"),
    [selected, select] = useState(null);
  const [modal, setModal] = useState(""),
    [query, setQuery] = useState(""),
    [following, filter] = useState(false),
    [dark, setDark] = useState(false);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true);
  const [list, setList] = useState([]);
  const lock = useRef(false);
  function go(name, id = null) {
    setPage(name);
    select(id);
    setModal("");
    setQuery("");
    setError("");
    window.scrollTo(0, 0);
  }
  function clear() {
    localStorage.removeItem(accountKey);
    setMe(null);
    setPeople([]);
    go("Home");
  }
  async function run(fn) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      if (e.status === 401) clear();
      setError(e.message || "Unable to reach the server.");
    } finally {
      lock.current = false;
      setBusy(false);
      setLoading(false);
    }
  }
  async function start(member) {
    const suggested = await api.suggested();
    setMe(member);
    setPeople(suggested);
    localStorage.setItem(accountKey, member.id);
  }
  useEffect(() => {
    run(async () => {
      const id = localStorage.getItem(accountKey);
      if (id && /^[a-f0-9]{24}$/i.test(id)) await start(await api.profile(id));
      else localStorage.removeItem(accountKey);
    });
    const esc = (e) => {
      if (e.key === "Escape") setModal("");
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    document.title = "InstaX • " + page;
  }, [dark, page]);
  const warning = error && (
    <button className="toast" role="alert" onClick={() => setError("")}>
      {error}
      <X size={16} />
    </button>
  );
  if (loading)
    return (
      <div className="grid h-screen place-items-center">
        <Logo />
      </div>
    );
  if (!me)
    return (
      <>
        {warning}
        <Access
          busy={busy}
          login={(form) => run(async () => start(await api.login(form)))}
          register={(form) =>
            run(async () => {
              await api.register(form);
              await start(
                await api.login({ email: form.email, password: form.password }),
              );
            })
          }
        />
      </>
    );

  const profile = selected || me;
  const suggestions = people.filter((u) => !me.following.includes(u.id));
  function visit(id) {
    if (id === me.id) return go("Profile");
    run(async () => go("Profile", await api.profile(id)));
  }
  function edit(e) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    if (!data.get("profilePicture").size) data.delete("profilePicture");
    if (!data.get("gender")) data.delete("gender");
    run(async () => {
      const updated = await api.edit(data);
      setMe({ ...updated, gender: data.get("gender") || me.gender });
      setModal("");
    });
  }
  function follow(u) {
    if (u.id === me.id) return null;
    const on = me.following.includes(u.id);
    return (
      <button
        className={on ? "soft" : "accent"}
        disabled={busy}
        onClick={() =>
          run(async () => {
            const active = await api.follow(u.id);
            const toggle = (arr, id) =>
              active ? [...new Set([...arr, id])] : arr.filter((x) => x !== id);
            const update = (p) =>
              p?.id === u.id
                ? { ...p, followers: toggle(p.followers, me.id) }
                : p;
            setMe({ ...me, following: toggle(me.following, u.id) });
            setPeople((list) => list.map(update));
            select(update);
            setList((list) => list.map(update));
          })
        }
      >
        {on ? "Unfollow" : "Follow"}
      </button>
    );
  }
  function row(u) {
    return (
      <div key={u.id} className="flex gap-3 items-center min-w-0">
        <button
          className="flex items-center gap-3 min-w-0 flex-1 text-left"
          onClick={() => visit(u.id)}
        >
          <Face u={u} />
          <span className="min-w-0 grid">
            <Name u={u} />
            <span className="muted truncate text-[13px]">
              {u.bio || (me.followers.includes(u.id) ? "Follows you" : "")}
            </span>
          </span>
        </button>
        {follow(u)}
      </div>
    );
  }
  function showList(type, owner = profile) {
    run(async () => {
      const accounts = [];
      for (const id of owner[type]) {
        if (id === me.id) accounts.push(me);
        else {
          try {
            accounts.push(await api.profile(id));
          } catch (e) {
            if (e.status !== 404) throw e;
          }
        }
      }
      setList(accounts);
      setModal(type);
    });
  }
  function nav(name) {
    const Icon = pages[name];
    return (
      <button
        key={name}
        aria-label={name}
        onClick={() => go(name)}
        className={"navitem " + (page === name ? "current" : "")}
      >
        {name === "Profile" ? <Face u={me} size={26} /> : <Icon size={24} />}
        <span className="navlabel">{name}</span>
      </button>
    );
  }
  const settings = () => setModal("Account");
  const matches = people.filter((u) =>
    (u.username + " " + u.bio)
      .toLowerCase()
      .includes(query.toLowerCase().trim().replace(/^@/, "")),
  );
  const empty = (Icon, title, detail) => (
    <section className="empty text-center">
      <Icon size={34} />
      <h2>{title}</h2>
      <p className="muted">{detail}</p>
    </section>
  );
  const directory = (users, title) => (
    <section className="grid gap-5">
      <div className="flex items-center justify-between">
        <h2>{title}</h2>
        <button
          title="Refresh accounts"
          disabled={busy}
          onClick={() => run(async () => start(await api.profile(me.id)))}
        >
          <RefreshCw size={17} />
        </button>
      </div>
      {users.length ? (
        users.map(row)
      ) : (
        <p className="muted">No accounts to show.</p>
      )}
    </section>
  );
  return (
    <>
      {warning}
      <aside className="rail">
        <button className="word" onClick={() => go("Home")}>
          <Logo />
        </button>
        <nav>{Object.keys(pages).map(nav)}</nav>
        <button
          className="navitem mt-auto"
          onClick={settings}
          aria-label="More"
        >
          <Menu />
          <span className="navlabel">More</span>
        </button>
      </aside>
      <header className="mobile">
        <button onClick={() => go("Home")}>
          <Logo />
        </button>
        <div className="flex gap-4">
          <button aria-label="Search" onClick={() => go("Search")}>
            <Search />
          </button>
          <button
            aria-label="Notifications"
            onClick={() => go("Notifications")}
          >
            <Heart />
          </button>
          <button aria-label="More" onClick={settings}>
            <Menu />
          </button>
        </div>
      </header>
      <div className="dock">
        {["Home", "Explore", "Reels", "Messages", "Profile"].map(nav)}
      </div>
      <div className="canvas">
        <main className={"shell " + (page === "Home" ? "" : "single")}>
          {page === "Home" ? (
            <>
              <div className="feed">
                <div className="tabs flex gap-7 border-b">
                  {["For you", "Following"].map((name, i) => (
                    <button
                      key={name}
                      className={following === !!i ? "chosen" : ""}
                      onClick={() => filter(!!i)}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                {empty(
                  Camera,
                  "No posts to display",
                  "The posts API is not available yet.",
                )}
                {following ? (
                  <button
                    className="soft mx-auto"
                    onClick={() => showList("following", me)}
                  >
                    View my connections
                  </button>
                ) : (
                  <div className="compact">
                    {directory(suggestions, "Suggested for you")}
                  </div>
                )}
              </div>
              <aside className="rightcol">
                <div className="mb-8">{row(me)}</div>
                {directory(suggestions.slice(0, 5), "Suggested for you")}
                {suggestions.length > 5 && (
                  <button className="accent mt-5" onClick={() => go("Explore")}>
                    See all
                  </button>
                )}
              </aside>
            </>
          ) : (
            <div className="min-w-0">
              <div className="flex items-center gap-3 mb-7">
                <button aria-label="Back home" onClick={() => go("Home")}>
                  <ArrowLeft />
                </button>
                <h1>{page}</h1>
              </div>
              {page === "Search" && (
                <>
                  <input
                    autoFocus
                    className="field mb-6"
                    placeholder="Search loaded accounts"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  {directory(matches, "People")}
                </>
              )}
              {page === "Explore" && directory(people, "Discover people")}
              {unavailable[page] &&
                empty(
                  pages[page],
                  unavailable[page],
                  "This feature is not connected to the server yet.",
                )}
              {page === "Profile" && (
                <>
                  <section className="profile">
                    <Face u={profile} size={105} />
                    <div className="min-w-0 grid gap-4">
                      <div className="flex gap-4 items-center flex-wrap">
                        <h2>
                          <Name u={profile} />
                        </h2>
                        {selected ? (
                          follow(profile)
                        ) : (
                          <button
                            className="soft"
                            onClick={() => setModal("Edit profile")}
                          >
                            Edit profile
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-4">
                        <span>
                          <b>{profile.postCount}</b> posts
                        </span>
                        {["followers", "following"].map((type) => (
                          <button
                            key={type}
                            disabled={busy}
                            onClick={() => showList(type)}
                          >
                            <b>{profile[type].length}</b> {type}
                          </button>
                        ))}
                      </div>
                      <p className="whitespace-pre-wrap break-words">
                        {profile.bio}
                      </p>
                    </div>
                  </section>
                  {empty(
                    Camera,
                    "Posts",
                    "The posts API is not available yet.",
                  )}
                </>
              )}
            </div>
          )}
        </main>
      </div>
      {modal && (
        <Box title={modal} close={() => setModal("")}>
          <div className="options">
            {modal === "Account" && (
              <>
                {row(me)}
                <button onClick={() => setModal("Edit profile")}>
                  <UserRound />
                  Edit profile
                </button>
                <button onClick={() => go("Saved")}>
                  <Bookmark />
                  Saved
                </button>
                <button onClick={() => setDark(!dark)}>
                  {dark ? <Sun /> : <Moon />}
                  {dark ? "Light" : "Dark"} mode
                </button>
                <button
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      await api.logout();
                      clear();
                    })
                  }
                >
                  <LogOut />
                  Log out
                </button>
              </>
            )}
            {modal === "Edit profile" && (
              <form className="grid gap-4" onSubmit={edit}>
                <Face u={me} size={70} />
                <label>
                  Profile picture
                  <input
                    name="profilePicture"
                    type="file"
                    className="field mt-2"
                    accept="image/*"
                  />
                </label>
                <label>
                  Bio
                  <textarea
                    name="bio"
                    className="field mt-2"
                    defaultValue={me.bio}
                  />
                </label>
                <label>
                  Gender
                  <select
                    name="gender"
                    className="field mt-2"
                    defaultValue={me.gender || ""}
                  >
                    <option value="">Keep current</option>
                    {["Male", "Female", "Other"].map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                </label>
                <button disabled={busy} className="pink">
                  Save changes
                </button>
              </form>
            )}
            {["following", "followers"].includes(modal) &&
              (list.length ? list.map(row) : "No accounts yet.")}
          </div>
        </Box>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
