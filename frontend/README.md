# JobAreSure Frontend

The complete client-side frontend application for **JobAreSure**—a job portal and employer/seeker recruitment management platform. This project has been developed as a single-page application (SPA) featuring rich, responsive interfaces, custom dashboard controls, and clean user experience paths.

## 🚀 Tech Stack

- **Core**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS, CSS Custom Properties (Variables)
- **State & Data Fetching**: TanStack React Query v5, Axios
- **Routing**: React Router Dom v7
- **Animations**: Framer Motion, GSAP
- **Icons**: Lucide React
- **Forms & Validation**: React Hook Form, Zod
- **Charts/Analytics**: Recharts

---

## 📂 Project Structure

```text
jobaresure-frontend/
├── public/                 # Static assets (favicons, logos)
├── src/
│   ├── api/                # API client configuration (axiosInstance)
│   ├── assets/             # Images, styles, global stylesheets
│   ├── components/         # Reusable UI components (JobCard, CompanyCard, etc.)
│   ├── context/            # Auth and Theme (Dark/Light Mode) contexts
│   ├── hooks/              # Custom reusable React hooks
│   ├── layouts/            # Dashboard layout structures (Seeker, Employer, Admin)
│   ├── pages/              # Router views and page components
│   │   ├── AdminDashboard/ # Admin-specific flows
│   │   ├── Auth/           # Login, registration, password reset
│   │   ├── EmployerDashboard/ # Job creation, applicant views
│   │   ├── Home/           # Main landing page
│   │   ├── Jobs/           # Browse jobs and details
│   │   ├── Organizations/  # Browse companies
│   │   └── SeekerDashboard/# Profile, skills, resumes, applications
│   ├── routes/             # Protected/Public routing rules
│   ├── services/           # API services for fetching backend endpoints
│   ├── types/              # TypeScript interface and type declarations
│   ├── utils/              # Helper functions and formatters
│   ├── App.css             # Main styling
│   ├── App.tsx             # Main routing registry and app setup
│   ├── index.css           # Global stylesheet and Tailwind directives
│   └── main.tsx            # DOM root entry point
├── .env.example            # Environment variables template
├── .gitignore              # Files to ignore in git commits
├── package.json            # Scripts and dependencies definition
├── tsconfig.json           # TypeScript configuration
└── vite.config.ts          # Vite bundle configuration
```

---

## 🛠️ Getting Started

### Prerequisites

Ensure you have **Node.js** (v18.x or above) installed on your system.

### 1. Install Dependencies

In the root of this frontend folder, run:

```bash
npm install
```

### 2. Configure Environment Variables

Duplicate the template environment file:

```bash
cp .env.example .env
```

Open `.env` and verify the values:
- `VITE_API_URL`: Points to your backend API gateway (e.g., `http://localhost:8080/api/v1`).

### 3. Run the Development Server

Start the application locally on [http://localhost:5173](http://localhost:5173):

```bash
npm run dev
```

### 4. Build for Production

Generate a static, production-optimized bundle inside the `dist` directory:

```bash
npm run build
```

---

## 🔌 Backend Connection & Proxy Configuration

During development, Vite is configured with a local API proxy to redirect requests from `/api` to the local backend gateway running on `http://localhost:8080`.
This configuration can be adjusted in [vite.config.ts](file:///c:/Users/Administrator/Downloads/jobaresure-frontend/vite.config.ts).

---

## 🐳 Docker Deployment

### 1. Build the Docker Image

Build the production-ready Docker image:

```bash
docker build -t jobaresure-frontend:latest .
```

To supply a custom API URL during build:

```bash
docker build --build-arg VITE_API_URL=https://api.yourdomain.com/api/v1 -t jobaresure-frontend:latest .
```

### 2. Run the Container

Run the container on port `80` (or map to another host port like `3000:80`):

```bash
docker run -d --name jobaresure-frontend -p 80:80 jobaresure-frontend:latest
```

Open [http://localhost](http://localhost) in your browser.

### 3. Using Docker Compose

Alternatively, start the service using Docker Compose:

```bash
docker compose up -d --build
```

