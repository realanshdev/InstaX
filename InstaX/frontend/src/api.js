export function normalize(u) {
  return {
    id: u._id || u.id,
    username: u.username,
    photo: u.profilePicture || "",
    bio: u.bio || "",
    followers: u.followers || [],
    following: u.following || [],
    gender: u.gender,
    postCount: u.posts?.length ?? 0,
  };
}
export async function request(route, method = "GET", data) {
  const multipart = data instanceof FormData;
  const res = await fetch("/api/v1/users/" + route, {
    method,
    credentials: "include",
    headers: data && !multipart ? { "Content-Type": "application/json" } : {},
    body: multipart ? data : JSON.stringify(data),
  });
  const result = await res.json().catch(() => null);
  if (!result)
    throw Error(
      "User API unavailable. Start your backend and check the Vite proxy.",
    );
  if (!res.ok) {
    if (route === "suggested-users" && res.status === 404)
      return { suggestedUsers: [] };
    const error = Error(result.message || "Request failed");
    error.status = res.status;
    throw error;
  }
  return result;
}
export const api = {
  login: async (data) => normalize((await request("login", "POST", data)).user),
  register: (data) => request("register", "POST", data),
  logout: () => request("logout", "POST"),
  profile: async (id) =>
    normalize((await request("profile/" + encodeURIComponent(id))).user),
  edit: async (data) =>
    normalize((await request("profile/edit", "PUT", data)).updatedUser),
  follow: async (id) =>
    (await request("follow/" + encodeURIComponent(id), "POST")).isFollowing,
  suggested: async () =>
    (await request("suggested-users")).suggestedUsers.map(normalize),
};
