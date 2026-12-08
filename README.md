# AVELOR — Fine Dining Restaurant Website

A full-stack fine-dining restaurant web application featuring an elegant dining experience, dynamic menu management, table reservations, and a protected admin dashboard.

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
- Table reservation form.
- Dining area selection: Middle Area and View Side.
- Reservation details and table assignment.

### Reservation Management
- Real-time table availability checks.
- Automatic table assignment based on guest capacity and availability.
- Reservation status management:
  - Pending
  - Confirmed
  - Cancelled
- 120-minute reservation duration.
- Conflict prevention using temporary table locks.
- Server-side validation to prevent overlapping reservations.

### Email Notifications
- Customer email address collected with each reservation.
- Confirmation email sent when the restaurant confirms a booking.
- Cancellation email sent when a reservation is cancelled.
- Email delivery integrated using Nodemailer and Brevo SMTP.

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

Never commit your `.env` file or expose your credentials.

### 4. Start the backend

```bash
node server.js
```

### 5. Install frontend dependencies

Open another terminal:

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