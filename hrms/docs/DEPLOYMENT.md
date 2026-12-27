# Deployment Guide (MongoDB Atlas + Render + Vercel)

Follow these steps to deploy **HRMS Workspace** live for free.

## 1. Database — MongoDB Atlas
1. Create a free M0 cluster at [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user and save the password.
3. Under **Network Access**, allow access from anywhere (`0.0.0.0/0`) for Render hosting.
4. Copy the connection string:
   ```text
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/hrms_db?retryWrites=true&w=majority
   ```
5. Seed initial demo data from your terminal (temporarily pointing `server/.env` to the Atlas URI):
   ```bash
   cd server
   npm run seed
   ```

## 2. Backend API — Render (or Railway)
1. Push this repository to GitHub.
2. Create a new **Web Service** on [Render](https://render.com) connected to your GitHub repo.
3. Configure service settings:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. Add Environment Variables:
   - `NODE_ENV` = `production`
   - `PORT` = `5000`
   - `MONGODB_URI` = your Atlas connection string
   - `JWT_SECRET` = a strong random string (32+ characters)
   - `JWT_EXPIRES_IN` = `7d`
   - `CLIENT_URL` = your Vercel frontend URL (e.g. `https://hrms-workspace.vercel.app`)
5. Deploy and verify `https://<your-render-url>/api/health`.

## 3. Frontend — Vercel
1. Import the same GitHub repository into [Vercel](https://vercel.com).
2. Configure project settings:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `client`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add Environment Variable:
   - `VITE_API_URL` = `https://<your-render-url>/api`
4. Deploy! (`client/vercel.json` is already included to support client-side React Router refresh.)
5. Copy the live Vercel URL back into Render's `CLIENT_URL` variable so CORS allows requests.
