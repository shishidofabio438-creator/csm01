# Operations Management System

A comprehensive hospital operations management platform built with modern web technologies.

## Project Overview

This is a full-stack application for managing hospital operations, including business modules, operational data, project tracking, and knowledge management.

## Technologies Used

- **Frontend**: Vite, TypeScript, React 18, shadcn-ui, Tailwind CSS
- **Backend**: Node.js, Express, TypeScript, MySQL, Knex.js
- **Authentication**: JWT, bcryptjs
- **State Management**: React Query
- **Form Handling**: React Hook Form
- **Validation**: Zod

## Quick Start

```bash
# Install dependencies
npm install
cd backend && npm install

# Configure environment
cp .env.example .env
cp backend/.env.example backend/.env
# Edit .env files with your database credentials

# Start both frontend and backend
./start.sh          # Linux/Mac
start.bat           # Windows
```

## Testing

```bash
# Run automated tests
./run-tests.sh
```

## Documentation

- [API Documentation](./backend/API_DOCUMENTATION.md)
- [Backend README](./backend/README.md)
