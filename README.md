# MediCare Pro — Doctor Appointment Management System (MERN + Razorpay)

A full-stack MERN (MongoDB, Express, React, Node.js) Doctor Management & Appointment System featuring **three dedicated role-based dashboards** (**Admin**, **Doctor**, and **Patient**), **Razorpay payment gateway integration**, and **single-command concurrent execution** for frontend and backend.

## Features

- **3 Role-Based Login Dashboards**:
  - **Admin (`/admin`)**: Clinic KPIs, Razorpay revenue tracking, add/remove/toggle doctors, manage all appointments, view registered patients.
  - **Doctor (`/doctor`)**: Appointment queue, clinical notes & prescription editor, earnings & visit stats, availability & fee settings.
  - **Patient (`/patient`)**: Search & filter doctors by specialization, real-time slot availability check, Razorpay booking payment, appointment history with Razorpay receipts & prescriptions.
- **Razorpay Integration**:
  - Backend order creation (`POST /api/payments/create-order`) using official `razorpay` SDK and HMAC-SHA256 signature verification (`POST /api/payments/verify`).
  - Automatic **Razorpay Test Checkout Simulator** when placeholder keys (`rzp_test_demo_key_id`) are in `backend/.env`, so you can test end-to-end payments immediately—or plug in your real Razorpay Test/Live keys to launch the official Razorpay Checkout modal.
- **Single-Command Concurrent Run**:
  - `npm run dev` at the root runs both the Express API (`:5001`) and Vite React Frontend (`:5173`) concurrently.

## Quick Start

1. **Install all dependencies** (root, backend, frontend):
   ```bash
   npm run install-all
   ```

2. **Ensure MongoDB is running** on `mongodb://127.0.0.1:27017` (or update `MONGODB_URI` in `backend/.env`).

3. **Seed demo accounts & doctors**:
   ```bash
   npm run seed
   ```

4. **Start frontend & backend concurrently in a single command**:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5001`

## Demo Credentials (Password: `Password@123`)

- **Admin**: `admin@medicare.com`
- **Doctor**: `doctor@medicare.com`
- **Patient**: `patient@medicare.com`
