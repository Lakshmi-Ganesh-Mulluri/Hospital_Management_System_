# Hospital Management System (HMS)

A full-stack web application for managing hospital operations, including patient management, doctor scheduling, appointments, and online consultations.

## 📋 Table of Contents

- [Features](#features)
- [Project Structure](#project-structure)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Running the Application](#running-the-application)
- [Project Features](#project-features)
- [API Endpoints](#api-endpoints)
- [Database](#database)

## ✨ Features

- **Patient Management**: Register and manage patient profiles
- **Doctor Management**: Maintain doctor information and schedules
- **Appointment Booking**: Schedule and track appointments
- **Staff Management**: Manage hospital staff
- **Online Consultation**: Facilitate remote consultations
- **Pharmacy Management**: Manage medicines and prescriptions
- **User Authentication**: Secure login and registration
- **Role-based Access**: Different dashboards for patients, doctors, and admins
- **Feedback System**: Collect patient feedback
- **Responsive Design**: Mobile-friendly interface

## 📁 Project Structure

```
hospital/
├── backend/                 # Node.js Express server
│   ├── src/
│   │   ├── models/         # Database schemas
│   │   ├── routes/         # API routes
│   │   ├── middleware/     # Authentication & middleware
│   │   ├── seed/           # Database seeding scripts
│   │   └── data/           # Local database storage
│   ├── server.js           # Main server file
│   ├── package.json        # Backend dependencies
│   └── tailwind.config.js  # Tailwind CSS configuration
│
├── frontend/               # React + Vite application
│   ├── src/
│   │   ├── components/     # Reusable React components
│   │   ├── pages/          # Page components
│   │   ├── services/       # API service layer
│   │   ├── assets/         # Images and static files
│   │   ├── App.jsx         # Main App component
│   │   └── Main.jsx        # Entry point
│   ├── package.json        # Frontend dependencies
│   └── vite.config.js      # Vite configuration
│
└── README.md               # Project documentation
```

## 🛠 Tech Stack

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web application framework
- **MongoDB** - NoSQL database
- **Tailwind CSS** - Utility-first CSS framework
- **PostCSS** - CSS transformation

### Frontend
- **React** - UI library
- **Vite** - Frontend build tool and dev server
- **Tailwind CSS** - Responsive styling
- **JavaScript (ES6+)** - Programming language

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v14 or higher) - [Download here](https://nodejs.org/)
- **npm** (comes with Node.js) or **yarn**
- **MongoDB** (local or cloud instance like MongoDB Atlas)
- **Git** - For version control

## 🚀 Installation

### 1. Clone the Repository
```bash
git clone <repository-url>
cd hospital
```

### 2. Install Backend Dependencies
```bash
cd backend
npm install
```

### 3. Configure Environment Variables
Create a `.env` file in the `backend/` directory:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/hospital
NODE_ENV=development
JWT_SECRET=your_secret_key_here
```

### 4. Install Frontend Dependencies
```bash
cd ../frontend
npm install
```

## ▶️ Running the Application

### Start the Backend Server
```bash
cd backend
npm start
```
The server will run on `http://localhost:5000`

### Start the Frontend Development Server (in a new terminal)
```bash
cd frontend
npm run dev
```
The frontend will run on `http://localhost:5173` (or another available port)

### Seed the Database (Optional)
To populate the database with initial data:
```bash
cd backend
npm run seed
```

## 🎯 Project Features

### User Roles
- **Admin**: Full system access, manage users and staff
- **Doctor**: View appointments, manage schedules, provide consultations
- **Patient**: Book appointments, view medical records, online consultations
- **Staff**: Manage operations and assist with administrative tasks

### Core Modules

1. **Authentication & Authorization**
   - User login and registration
   - Role-based access control
   - Secure password management

2. **Patient Management**
   - Patient profile creation and updates
   - Medical history tracking
   - Appointment management

3. **Doctor Management**
   - Doctor profiles and credentials
   - Schedule management
   - Appointment tracking

4. **Appointments**
   - Book appointments with doctors
   - View appointment history
   - Appointment status tracking

5. **Online Consultation**
   - Remote consultations
   - Video/chat integration ready
   - Prescription management

6. **Pharmacy**
   - Medicine inventory
   - Prescription fulfillment
   - Medicine search

7. **Feedback & Support**
   - Patient feedback collection
   - Support tickets
   - Contact management

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login

### Users
- `GET /api/users` - Get all users
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

### Patients
- `GET /api/patients` - Get all patients
- `POST /api/patients` - Create new patient
- `GET /api/patients/:id` - Get patient by ID
- `PUT /api/patients/:id` - Update patient

### Doctors
- `GET /api/doctors` - Get all doctors
- `POST /api/doctors` - Create new doctor
- `GET /api/doctors/:id` - Get doctor by ID
- `PUT /api/doctors/:id` - Update doctor

### Appointments
- `GET /api/appointments` - Get all appointments
- `POST /api/appointments` - Create appointment
- `GET /api/appointments/:id` - Get appointment by ID
- `PUT /api/appointments/:id` - Update appointment
- `DELETE /api/appointments/:id` - Cancel appointment

### Staff
- `GET /api/staff` - Get all staff
- `POST /api/staff` - Create staff member
- `PUT /api/staff/:id` - Update staff

## 💾 Database

The project uses **MongoDB** for data storage. The database includes the following collections:

- **Users** - System users (patients, doctors, staff, admin)
- **Patients** - Patient information and medical records
- **Doctors** - Doctor profiles and specializations
- **Appointments** - Appointment records
- **Staff** - Staff member information
- **Medicines** - Pharmacy inventory

## 📝 Development Guidelines

### Code Structure
- Keep components modular and reusable
- Follow React best practices
- Use middleware for authentication
- Organize API routes by feature

### Running Tests
```bash
# Backend tests (if configured)
cd backend
npm test

# Frontend tests (if configured)
cd frontend
npm test
```

## 🤝 Contributing

1. Create a new branch for your feature
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. Commit your changes
   ```bash
   git commit -m "Add your commit message"
   ```

3. Push to your branch
   ```bash
   git push origin feature/your-feature-name
   ```

4. Create a Pull Request

## 📄 License

This project is open-source and available under the MIT License.

## 📧 Support

For support, email support@hospital-management.com or create an issue in the repository.

---

**Happy Coding!** 🚀
