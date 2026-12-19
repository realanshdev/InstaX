# InstaX
Extract into a new folder so no obsolete frontend files remain. Use Node 22.12+ or 24. Place your private configuration file at InstaX/backend/.env next to index.js. Use fresh credentials if the old ones were exposed. Never commit that file.

Inside InstaX open two terminals.

Terminal 1
    cd backend
    npm ci
    npm run dev

Terminal 2
    cd frontend
    npm ci
    npm run dev

Open http://localhost:5173. Register or log in. Both servers need to be running. The Vite proxy defaults to localhost:8800. For another backend port set API_TARGET in frontend/.env.local.

The supplied backend mounts only user routes. Media and messaging screens are unavailable until the corresponding APIs are added. See frontend/README.md for details.
