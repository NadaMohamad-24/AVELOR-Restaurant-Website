# AVELOR — Fine Dining Restaurant Website

A full-stack fine-dining restaurant web application featuring an elegant dining experience, dynamic menu management, table reservations, automated email notifications, and a protected admin dashboard.

## 🌐 Live Demo

- **Website:** https://avelor-restaurant-website.vercel.app
- **Admin Dashboard:** https://avelor-restaurant-website.vercel.app/admin
- **Backend API:** https://avelor-backend.onrender.com
- **GitHub Repository:** https://github.com/NadaMohamad-24/AVELOR-Restaurant-Website

## ✨ Features

### Customer Experience
- Elegant, responsive restaurant website.
- Dynamic menu loaded from MongoDB.
- Menu categories and food item details.
- Table reservation form with customer contact information.
- Dining area selection: Middle Area and View Side.
- Reservation details and table assignment.

### Reservation Management
- Real-time table availability checks.
- Automatic table assignment based on guest capacity and availability.
- Reservation status management:
  - **Pending** — awaiting restaurant review.
  - **Confirmed** — approved by the restaurant.
  - **Cancelled** — cancelled by the restaurant.
- 120-minute reservation duration.
- Conflict prevention using temporary table locks.
- Server-side validation to prevent overlapping reservations.

### Email Notifications
- Customer email address is collected and validated with each reservation.
- New reservations remain pending until reviewed by the restaurant.
- No confirmation email is sent when a customer first submits a reservation request.
- A confirmation email is sent when the restaurant confirms the reservation through the Admin Dashboard.
- A cancellation email is sent when the restaurant cancels a reservation.
- Email notifications are integrated using Nodemailer and Brevo SMTP.
- Branded AVELOR email templates provide reservation updates to customers.

### Admin Dashboard
- Protected admin authentication.
- Reservation management and status updates.
- View reservation details.
- Menu management.
- Secure backend API access.

## 🛠️ Tech Stack

**Frontend**
- React
- Vite
- JavaScript
- CSS

**Backend**
- Node.js
- Express.js
- REST API
- Nodemailer

**Database**
- MongoDB Atlas
- Mongoose

**Deployment & Services**
- Vercel — Frontend
- Render — Backend
- Brevo — Transactional Email

## 📁 Project Structure

```text
AVELOR/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── Admin.jsx
│   │   └── ...
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── models/
│   │   ├── Reservation.js
│   │   ├── TableLock.js
│   │   ├── Menu.js
│   │   └── Order.js
│   ├── seed/
│   ├── server.js
│   └── package.json
│
└── README.md
```

## 🚀 Local Installation

### 1. Clone the repository

```bash
git clone https://github.com/NadaMohamad-24/AVELOR-Restaurant-Website.git
cd AVELOR-Restaurant-Website
```

### 2. Install backend dependencies

```bash
cd server
npm install
```

### 3. Configure backend environment variables

Create a `.env` file inside the `server` directory:

```env
MONGO_URI=your_mongodb_connection_string
ADMIN_PASSWORD=your_admin_password
JWT_SECRET=your_jwt_secret

SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_USER=your_brevo_smtp_login
SMTP_PASS=your_brevo_smtp_key
EMAIL_FROM=AVELOR Reservations <your_verified_sender_email>
```

| Variable | Description |
|---|---|
| `MONGO_URI` | MongoDB Atlas connection string |
| `ADMIN_PASSWORD` | Admin login password |
| `JWT_SECRET` | Secret used for authentication tokens |
| `SMTP_HOST` | Brevo SMTP server |
| `SMTP_PORT` | SMTP connection port |
| `SMTP_USER` | Brevo SMTP login |
| `SMTP_PASS` | Brevo SMTP key |
| `EMAIL_FROM` | Verified sender name and email |

**Important:** Never commit your `.env` file or expose your credentials. Use your own verified Brevo sender details.

### 4. Start the backend

From the `server` directory:

```bash
node server.js
```

### 5. Install frontend dependencies

Open another terminal at the project root:

```bash
cd client
npm install
```

### 6. Start the frontend

```bash
npm run dev
```

Open the local development URL displayed by Vite.

## 🔐 Security

- Protected admin authentication.
- JWT-based authentication.
- Environment variables for sensitive configuration.
- Server-side validation.
- Reservation conflict checks.
- Temporary table locks to reduce simultaneous booking conflicts.

## 👩‍💻 Developed By

**Nada Mohammad**

Computer Science Engineering Student  
Aspiring Full-Stack Developer

- **GitHub:** https://github.com/NadaMohamad-24
- **Portfolio:** https://nada-portfolio-brown.vercel.app

---

*Designed and developed with passion by Nada Mohammad.*
