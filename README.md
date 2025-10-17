
## Project: CSTech MERN Assignment


- Admin Login (JWT)
- Agent Creation & Management
- CSV/XLSX Upload + Equal Distribution among up to 5 Agents
- Persist and Display Distributed Lists

---


---

## Tech Stack
- Backend: Node.js, Express.js, MongoDB (Mongoose), JWT, Multer, xlsx, csv-parse
- Frontend: React (CRA), Fetch API
- Docs: Swagger UI (OpenAPI 3)

---

## Prerequisites
- Node 18+
- npm

---

## Environment Variables

Create `server/.env`:
```env
PORT=5000
MONGO_URI=mongodb+srv://root:root@cluster0.zelc26g.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0
DB_NAME=cstech_assignment
JWT_SECRET=change_me
CLIENT_ORIGIN=http://localhost:3000
```

Create `client/.env`:
```env
REACT_APP_API_BASE_URL=http://localhost:5000/api
PORT=3001
```
If the client shows "Failed to fetch", ensure the server is running, `REACT_APP_API_BASE_URL` points to the correct server URL, and CORS allows your client origin.

---

## Project Setup 🧑‍💻

### 1) Clone & Install
```bash
git clone <repo-url>
cd CSTech_MERN_Assignment_SaketKeshri
cd server && npm install && cd ../client && npm install
```

### 2) Start Servers (two terminals)
```bash
cd server
npm run dev    # or: node src/index.js
```
```bash
cd client
npm start      # runs on http://localhost:3001
```

On backend start, a default admin is auto-seeded if missing.

---

## Admin Credentials
- Email: `admin@example.com`
- Password: `admin123`

The login form validates email format and requires a 6+ character password. A show/hide toggle is available for convenience.

### Password Policy (Corporate Style)
- Minimum 8 characters
- Must include: uppercase, lowercase, number, and special character
- Endpoints:
  - Admin change own password: `POST /api/auth/change-password` (JWT required)
    - Body: `{ "currentPassword": "...", "newPassword": "..." }`
  - Admin update agent password: `POST /api/agents/{id}/password` (JWT required)
    - Body: `{ "newPassword": "..." }`

---

## Features
- Admin login with JWT authentication
- Agents: create, list, delete
- Upload `.csv`, `.xlsx`, `.xls` with columns: `FirstName, Phone, Notes`
- Items are distributed equally across up to 5 agents (round-robin)
- Assignments saved in MongoDB and visible on the dashboard
- Responsive UI: dashboard collapses to a single column on smaller screens

---

## CSV/XLSX Format
Required columns: `FirstName, Phone`
Optional column: `Notes`

Example CSV:
```csv
FirstName,Phone,Notes
Alice,9999999999,VIP
Bob,8888888888,
```

---

## API Docs (Swagger)
- Swagger UI: `http://localhost:5000/api/docs`
- OpenAPI JSON: `http://localhost:5000/api/docs.json`

Use the "Authorize" button and paste: `Bearer <JWT_TOKEN>`.

Documented endpoints:
- `POST /api/auth/seed-admin`
- `POST /api/auth/login`
- `GET /api/agents`
- `POST /api/agents`
- `DELETE /api/agents/{id}`
- `POST /api/upload` (multipart/form-data)
- `GET /api/upload/batch/{batchId}`
- `GET /api/upload/agent/{agentId}`

---

## Quick API Test (cURL)
```bash
# Login
curl -s -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin123"}'

# List agents
curl -H "Authorization: Bearer <TOKEN>" http://localhost:5000/api/agents
```

---

## Directory Structure
```
server/
  src/
    index.js
    middleware/
    models/ (User, Agent, Assignment)
    routes/ (auth.routes.js, agent.routes.js, upload.routes.js)
client/
  src/
    App.js, App.css, api.js
```





---

## Authors
@Saket Kumar Keshri


