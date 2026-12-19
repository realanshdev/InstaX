import { test } from "node:test";
import assert from "node:assert/strict";
import { api } from "../src/api.js";
test("matches existing user router and controller response shapes", async () => {
  const calls = [];
  const member = {
    _id: "abc",
    username: "ansh",
    profilePicture: "profile.jpg",
  };
  global.fetch = async (url, init) => {
    calls.push([url.slice("/api/v1/users/".length), init.method]);
    assert.equal(init.credentials, "include");
    if (init.method === "PUT") {
      assert.ok(init.body instanceof FormData);
      assert.equal(init.body.get("bio"), "hello");
      assert.ok(init.body.has("profilePicture"));
    }
    return Response.json({
      user: init.method === "POST" ? { id: "abc", username: "ansh" } : member,
      updatedUser: member,
      isFollowing: true,
      suggestedUsers: [member],
    });
  };
  await api.register({ username: "ansh" });
  assert.equal((await api.login({})).id, "abc");
  assert.equal((await api.profile("abc")).photo, "profile.jpg");
  const form = new FormData();
  form.set("bio", "hello");
  form.set("profilePicture", new Blob(["test"]));
  assert.equal((await api.edit(form)).id, "abc");
  assert.equal(await api.follow("abc"), true);
  assert.equal((await api.suggested()).length, 1);
  await api.logout();
  assert.deepEqual(calls, [
    ["register", "POST"],
    ["login", "POST"],
    ["profile/abc", "GET"],
    ["profile/edit", "PUT"],
    ["follow/abc", "POST"],
    ["suggested-users", "GET"],
    ["logout", "POST"],
  ]);
});
test("handles empty suggestions and session expiry", async () => {
  global.fetch = async () =>
    Response.json({ message: "none" }, { status: 404 });
  assert.deepEqual(await api.suggested(), []);
  global.fetch = async () =>
    Response.json({ message: "Unauthorized" }, { status: 401 });
  await assert.rejects(api.profile("abc"), { status: 401 });
});
