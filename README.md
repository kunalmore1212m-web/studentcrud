# Lead Management System

A full-stack Lead Management System built with React, Node.js, Express and MongoDB.

## Features

- Create, view, edit and delete leads
- Search leads by name, email or phone
- Filter leads by status and source
- Sort by name, creation date, follow-up date or status
- Server-side pagination
- Dashboard with total leads and status breakdown
- Today's follow-ups
- Overdue follow-ups
- Frontend and backend form validation
- Delete confirmation
- MongoDB persistence

## Requirements

- Node.js and npm
- MongoDB Atlas account or local MongoDB
- VS Code

## 1. Configure MongoDB

1. Open `backend`.
2. Copy `.env.example` and rename the copy to `.env`.
3. Add your MongoDB connection string:

```env
MONGO_URI=mongodb+srv://USERNAME:PASSWORD@YOUR_CLUSTER.mongodb.net/leadManagement?retryWrites=true&w=majority
PORT=5001
```

Keep your real `.env` private. Do not upload it publicly or include your database password in a submission ZIP. If your password contains special characters such as `@`, encode them in the URI (for example, `@` becomes `%40`).

## 2. Start the backend

Open a terminal in the `backend` folder:

```bash
npm install
npm run dev
```

Expected output:

```text
MongoDB Connected Successfully
Server is running on port 5001
```

The server uses port 5001 by default to avoid a conflict with an existing process on port 5000. You can change `PORT` in `backend/.env` if needed.

## 3. Start the frontend

Open a second terminal in the `frontend` folder:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

The frontend calls `http://localhost:5001/api/students` by default. To use another backend URL, create `frontend/.env` with:

```env
VITE_API_URL=http://localhost:5001/api/students
```

Restart Vite after changing frontend environment variables.

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/students` | List leads with search, filters, sorting and pagination |
| POST | `/api/students` | Create a lead |
| PUT | `/api/students/:id` | Update a lead |
| DELETE | `/api/students/:id` | Delete a lead |
| GET | `/api/students/dashboard` | Total leads and status breakdown |
| GET | `/api/students/follow-ups/today` | Today's follow-ups |
| GET | `/api/students/follow-ups/overdue` | Overdue follow-ups |

### Example list request

```text
GET /api/students?search=rahul&status=New&source=Website&sortBy=name&order=asc&page=1&limit=5
```

### Example create request body

```json
{
  "name": "Rahul Sharma",
  "email": "rahul@example.com",
  "phone": "9876543210",
  "source": "Website",
  "status": "New",
  "followUpDate": "2026-12-02"
}
```

## Important notes

- The existing MongoDB model has been changed from `course` to lead fields (`phone`, `source`, `status`, `followUpDate`). Old student records containing only `course` will not automatically become valid leads. Add new lead records or migrate old data before your demonstration.
- Follow-up date boundaries are calculated using the backend server's local timezone. Configure the server timezone consistently with the users' expectations.
- This ZIP contains `.env.example`, not your real `.env`. Add your own local connection string before running.
- Before submission, test create, edit, delete, search, filters, sorting, pagination, dashboard and follow-up sections against your MongoDB database.
"# studentcrud" 
