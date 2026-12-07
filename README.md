# HashCraft React Full Stack + Anti-Cheat MVP

Original HashCraft gaming/mining platform using React + Vite, Node.js + Express and MySQL. This is an original product concept, not a copy of another site's code or artwork.

## Included
- React responsive app: Dashboard, Profile, Mining Room, Gaming, Tasks, Shop preview, Wallet ledger, Leaderboard and Admin Panel.
- Node/Express API, MySQL, bcrypt password hashing, short-lived JWT, Helmet, strict CORS allow-list, request size limits and endpoint rate limits.
- New accounts start at 0 GH.
- Flappy Hash: 18 gates / 180 GH reward, each boost active for 12 hours; losses earn nothing.
- Server-created one-use game sessions, session expiry, replay protection, server-side timing checks, transactional reward issuance and security event logging.
- Admin account status controls and security-event view.
- No external font/CDN dependency.

## Requirements
- Node.js 20+ and npm
- MySQL 8+

## Setup
1. Create a MySQL database and a dedicated DB user with only required privileges.
2. Import `database/schema.sql`.
3. Copy `server/.env.example` to `server/.env`; set DB credentials, exact frontend origin and a cryptographically random JWT_SECRET (48+ characters).
4. From the project root run `npm install`, `npm run install:all`, then `npm run dev`.
5. Frontend defaults to http://localhost:5173 and API to http://localhost:4000. Set `VITE_API_URL` in `client/.env` when deployed.
6. To grant the first administrator, run this SQL manually for the trusted account: `UPDATE users SET is_admin=1 WHERE email='your-verified-email@example.com';` Do not expose this operation publicly.

## Important security limits
This is a security-hardened development MVP, not a guarantee of cheat-proof gameplay or production financial security. Browser game physics still execute on the client; a determined attacker can automate plausible timings. Server timing checks, one-use sessions, cooldowns and audit logs raise the cost of simple score spoofing but do not constitute full server-authoritative simulation. Before real-value rewards, move gameplay simulation to a trusted server or use a verifiable deterministic simulation with server-issued challenge data, add email verification, password reset, 2FA, refresh-token rotation, anomaly review, backups, monitoring, WAF/DDoS protection, penetration testing and independent security review.

Shop purchases, task claims, real mining, blockchain, deposits and withdrawals are not implemented. GH is an in-game demo power unit only, not cryptocurrency or cash. Deploy only behind HTTPS and never use real funds until professionally audited.
