# InstaX frontend
React, Tailwind CSS, Lucide and Vite. See ../README.md for local setup.

src/api.js calls the seven mounted user endpoints with cookies included. The UI supports registration, login, logout, profile lookup, profile edits (multipart), follow toggling and suggestions. Search covers loaded profiles. Profile post counts use the IDs returned by the server. The profile ID is kept in localStorage for page refresh. Authentication uses the server cookie. No posts or messages are persisted by the browser. Old data from earlier builds is ignored, not erased.

The backend has no mounted routes for feed, comments, publishing, stories, reels, messages, notifications or bookmarks. Corresponding controls are hidden or display unavailable states.

Run npm test for isolated request tests with mocked responses and npm run build to create dist. In production proxy /api to Express on the same origin.
