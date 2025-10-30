### **Publisher's Pre-Flight Checklist**

- [ ] **Visible Fonts**: Have you double-checked that all text within your custom screenshots and diagrams is large, clear, and uses a consistent font?
- [ ] **Visible Screenshots**: Are all screenshot placeholders (`[INSERT SCREENSHOT: ...]`) replaced with your actual, annotated images?
- [ ] **Blogger Steps**: If posting on a blog, have you converted the Markdown to HTML and ensured all formatting is correct?
- [ ] **Event Registration**: Have you registered for the DockerShowdown event?

---

_Note: All screenshots and diagrams in this document must use visible, consistent fonts for academic clarity._

### **1. Name of the DA3**

Containerizing and Orchestrating a Full-Stack Task Management Application (TaskZen) with Docker and Docker Compose.

### **2. Introduction**

This document provides a detailed, step-by-step account of containerizing a modern, full-stack web application, "TaskZen." The application consists of a Python-based FastAPI backend and a React.js frontend. The primary goal of this exercise is to encapsulate each service into a portable, isolated Docker container, orchestrate their deployment using Docker Compose, and finally, publish the resulting images to a public container registry (Docker Hub). This process demonstrates a fundamental DevOps workflow for ensuring consistency, scalability, and ease of deployment across different environments.

### **3. Objectives of Part 1**

The primary objective of Part 1 is to achieve standalone containerization for the frontend and backend services. This involves:

- Creating a dedicated `Dockerfile` for the Python FastAPI backend to define its environment, dependencies, and execution command.
- Creating a multi-stage `Dockerfile` for the React frontend to build the static assets and serve them efficiently using an Nginx web server.
- Building Docker images for each service locally and verifying their integrity.
- Running each container independently to confirm that the services operate correctly in isolation.

### **4. Objectives of Part 2**

The objective of Part 2 is to orchestrate the separately containerized services into a cohesive, single-command deployment. This is achieved by:

- Creating a `docker-compose.yml` file to define the multi-container application stack, including the backend and frontend services.
- Establishing network communication between the frontend and backend containers.
- Managing service dependencies to ensure the backend starts before the frontend attempts to connect.
- Launching the entire application stack using a single `docker-compose up` command and verifying inter-container connectivity.

### **5. Objectives of Part 3**

The final objective is to make the containerized application distributable and publicly accessible for deployment on any machine with Docker. This involves:

- Authenticating with Docker Hub via the Docker CLI.
- Correctly tagging the locally built frontend and backend images with the Docker Hub repository namespace.
- Pushing the tagged images to the public Docker Hub registry.
- Verifying the successful upload by checking the Docker Hub web interface and pulling the images on a different system.

### **6. Names of the containers involved and download links**

This project is built from original source code and does not use pre-existing containers from external sources. The base images used in the `Dockerfile` configurations are official, open-source images:

- **`python:3.11-slim`**: The official lightweight Python image used for the backend service.
  - **Download Link**: [https://hub.docker.com/\_/python](https://hub.docker.com/_/python)
- **`node:22-alpine`**: The official lightweight Node.js image used for the build stage of the frontend service.
  - **Download Link**: [https://hub.docker.com/\_/node](https://hub.docker.com/_/node)
- **`nginx:alpine`**: The official lightweight Nginx image used to serve the static frontend assets.
  - **Download Link**: [https://hub.docker.com/\_/nginx](https://hub.docker.com/_/nginx)

### **7. Other software involved and purpose**

**Development Tools**

- **Node.js 22+**: JavaScript runtime environment for frontend development and build processes
- **Python 3.11+**: Programming language for backend API development
- **Docker Desktop**: Container platform for building, running, and managing containerized applications
- **Docker Compose 3.9**: Multi-container orchestration tool for defining and running application stacks
- **Visual Studio Code**: Integrated Development Environment (IDE) for code development and project management

**Frontend Technologies**

- **React 19.1.1**: Modern JavaScript library for building interactive user interfaces
- **Vite 7.1.2**: Next-generation frontend build tool and development server with hot module replacement
- **Tailwind CSS 4.1.12**: Utility-first CSS framework for rapid UI development
- **React Router DOM 7.8.2**: Declarative routing library for React single-page applications
- **Lucide React 0.542.0**: Icon library providing beautiful and consistent SVG icons
- **Nginx Alpine**: Lightweight web server for serving static frontend assets in production

**Backend Technologies**

- **FastAPI 0.116.1+**: Modern, high-performance Python web framework for building REST APIs
- **Uvicorn 0.35.0+**: Lightning-fast ASGI server for running FastAPI applications
- **Pydantic**: Data validation library using Python type annotations
- **SQLAlchemy 2.0.43+**: Python SQL toolkit and Object-Relational Mapping (ORM) library
- **iCalendar 6.0.0+**: Python library for parsing and generating iCalendar files
- **python-dateutil 2.8.2+**: Extensions to the standard Python datetime module

**Database & Authentication**

- **Supabase 2.18.1+**: Open-source Firebase alternative providing PostgreSQL database, authentication, and auto-generated APIs
- **PostgreSQL**: Robust relational database system with Row Level Security (RLS) for data isolation
- **Supabase Auth**: Built-in authentication system with user management and session handling

**Supporting Tools**

- **python-dotenv 1.1.1+**: Environment variable management for secure configuration
- **ESLint 9.33.0**: JavaScript linting tool for code quality and consistency
- **PostCSS 8.5.6**: Tool for transforming CSS with JavaScript plugins

### **8. Overall architecture diagrams and explanations**

**Text Description of the Flow:**

The overall architecture follows a standard client-server model, externalized through Docker containers.

1.  **Part 1 (Containerization)**: The `backend` source code is the input to its `Dockerfile`, producing a `taskzen-backend` Docker image. Similarly, the `frontend` source code is the input to its `Dockerfile`, producing a `taskzen-frontend` image. The output is two independent, runnable Docker images stored locally.
2.  **Part 2 (Orchestration)**: The `docker-compose.yml` file takes the two build contexts (`frontend` and `backend` directories) as input. The `docker-compose up` command triggers the image builds and then starts two containers. The `frontend` container, upon receiving a user request from a web browser, makes an API call to the `backend` container over the Docker-managed network. The output is a fully functional, networked application running locally.
3.  **Part 3 (Distribution)**: The locally built `taskzen-frontend` and `taskzen-backend` images are the input. The `docker push` command sends these images to Docker Hub. The output is the public availability of these images in a remote repository for anyone to pull and run.

**Full DA Input/Output Flow:**
A user interacts with their web browser, which sends an HTTP request to the Nginx server in the `taskzen-frontend` container. Nginx serves the React application. The React app then makes API calls to the FastAPI server in the `taskzen-backend` container. The backend processes these requests, queries the external Supabase PostgreSQL database, and returns a response to the frontend, which then updates the UI for the user.

**Logical Issues Found:**
The provided architecture is logically sound for a modern web application. The separation of concerns between the frontend, backend, and database is clear. The use of Nginx to serve the static React build is a production-ready practice. The only potential point of failure is the network dependency on the external Supabase database; if the containers cannot reach the internet, the application will fail. This is an acceptable design choice for this architecture.

**ASCII Architecture Diagram:**

```plantuml
@startuml
!theme plain
skinparam rectangle {
    BorderColor #555
    BackgroundColor #EEE
}
skinparam node {
    BorderColor #555
    BackgroundColor #FFF
}

package "User's Machine" {
    node "Web Browser" as Browser
}

package "Docker Environment" {
    rectangle "Frontend Container (taskzen_frontend)" as FE_Container {
        rectangle "Nginx" as Nginx
        rectangle "React App (Static Files)" as React
    }

    rectangle "Backend Container (taskzen_backend)" as BE_Container {
        rectangle "FastAPI Server" as FastAPI
    }
}

cloud "Supabase Cloud" {
    database "PostgreSQL DB" as DB
}

Browser -> FE_Container : "HTTP Request (Port 5173)"
FE_Container -> Browser : "Serves React App"
Nginx -> React

React -> BE_Container : "API Call (e.g., /tasks)"
FastAPI -> DB : "SQL Query"
DB --> FastAPI : "Returns Data"
FastAPI --> React : "JSON Response"

@enduml
```

**REDRAW this diagram in a drawing tool with visible fonts inside blocks.**

**Architecture Explanation:**

The system employs a decoupled, service-oriented architecture implemented with Docker containers. The user-facing component is a `taskzen-frontend` container, which runs a lightweight Nginx server. This server's sole responsibility is to efficiently deliver the pre-built static files of the React.js single-page application (SPA) to the user's browser. This containerization ensures that the frontend's environment and dependencies are isolated and consistent.

All business logic, data processing, and database interactions are handled by the `taskzen-backend` container. This container runs a FastAPI application, exposing a RESTful API that the frontend consumes. By separating the backend, we can scale, update, and maintain it independently of the user interface. This backend container communicates with an external, cloud-hosted Supabase instance, which provides the PostgreSQL database for data persistence and handles user authentication, ensuring data is securely managed outside the containerized environment.

### **9. Procedure — Part 1 (Dockerizing Frontend and Backend Separately)**

In this part, we create Docker images for the frontend and backend applications individually.

**Step 1: Create Backend `Dockerfile`**
A `Dockerfile` is created in the `backend` directory to define the steps for building the Python application image.

```dockerfile
# backend/Dockerfile

# Use official Python image
FROM python:3.11-slim

WORKDIR /app

# Install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy code
COPY . .

# Expose FastAPI port
EXPOSE 8000

# Run FastAPI app
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

[INSERT SCREENSHOT: part1_step1_backend_dockerfile.png]

**Step 2: Build the Backend Docker Image**
Navigate to the project's root directory and run the build command.

```bash
docker build -t taskzen-backend ./backend
```

[INSERT SCREENSHOT: part1_step2_backend_build.png]

**Step 3: Run the Backend Container**
Run the newly created image as a container to verify it works.

```bash
docker run -d -p 8000:8000 --name my-backend-app taskzen-backend
```

[INSERT SCREENSHOT: part1_step3_backend_run.png]

**Step 4: Create Frontend `Dockerfile`**
A multi-stage `Dockerfile` is created in the `frontend` directory. The first stage builds the React app, and the second stage serves the build artifacts with Nginx.

```dockerfile
# frontend/Dockerfile

# Stage 1: Build the app
FROM node:22-alpine AS build

WORKDIR /app

# Copy package files first (for caching)
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy the rest of your app
COPY . .

# Build your Vite app (output goes to /app/dist)
RUN npm run build

# Stage 2: Serve using Nginx
FROM nginx:alpine

# Copy custom nginx config to handle SPA routes
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy build output from previous stage
COPY --from=build /app/dist /usr/share/nginx/html

# Expose port 80
EXPOSE 80

# Start Nginx
CMD ["nginx", "-g", "daemon off;"]
```

[INSERT SCREENSHOT: part1_step4_frontend_dockerfile.png]

**Step 5: Build the Frontend Docker Image**
From the root directory, build the frontend image.

```bash
docker build -t taskzen-frontend ./frontend
```

[INSERT SCREENSHOT: part1_step5_frontend_build.png]

**Step 6: Run the Frontend Container**
Run the frontend container and map the port to access it from the browser.

```bash
docker run -d -p 5173:80 --name my-frontend-app taskzen-frontend
```

[INSERT SCREENSHOT: part1_step6_frontend_run.png]

### **10. Procedure — Part 2 (Orchestrating with Docker Compose)**

Here, we use Docker Compose to manage and run the multi-container application.

**Step 1: Create `docker-compose.yml` File**
Create a `docker-compose.yml` file in the project root to define both services.

```yaml
# docker-compose.yml
version: "3.9"

services:
  backend:
    build:
      context: ./backend
    container_name: taskzen_backend
    ports:
      - "8000:8000"
    command: uvicorn main:app --host 0.0.0.0 --port 8000
    restart: always
    # Example of how a healthcheck could be added
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/docs"]
      interval: 30s
      timeout: 10s
      retries: 3

  frontend:
    build:
      context: ./frontend
    container_name: taskzen_frontend
    ports:
      - "5173:80"
    depends_on:
      backend:
        condition: service_healthy # Use this with healthcheck
    restart: always
```

[INSERT SCREENSHOT: part2_step1_compose_file.png]

**Step 2: Launch the Application Stack**
Run a single command from the root directory to build and start both containers.

```bash
docker-compose up --build -d
```

[INSERT SCREENSHOT: part2_step2_compose_up.png]

**Step 3: Verify Running Containers**
Check the status of the running containers to ensure both are up and healthy.

```bash
docker-compose ps
```

[INSERT SCREENSHOT: part2_step3_compose_ps.png]

**Step 4: Basic Troubleshooting**
To view logs for a specific service (e.g., the backend):

```bash
docker-compose logs backend
```

To stop and remove the containers:

```bash
docker-compose down
```

### **11. Procedure — Part 3 (Uploading to Docker Hub)**

This part covers publishing the custom images to a public registry.

**Step 1: Log in to Docker Hub**
Use the Docker CLI to authenticate with your Docker Hub account.

```bash
docker login
```

[INSERT SCREENSHOT: part3_step1_docker_login.png]

**Step 2: Tag the Local Images**
Tag your local images with your Docker Hub username and repository name. Replace `your-dockerhub-username` with your actual username.

```bash
docker tag taskzen-backend your-dockerhub-username/taskzen-backend:latest
docker tag taskzen-frontend your-dockerhub-username/taskzen-frontend:latest
```

[INSERT SCREENSHOT: part3_step2_docker_tag.png]

**Step 3: Push the Images to Docker Hub**
Push the tagged images to the remote repository.

```bash
docker push your-dockerhub-username/taskzen-backend:latest
docker push your-dockerhub-username/taskzen-frontend:latest
```

[INSERT SCREENSHOT: part3_step3_docker_push.png]

**Step 4: Verify on Docker Hub**
Navigate to your Docker Hub profile in a web browser to confirm that both repositories (`taskzen-backend` and `taskzen-frontend`) have been created and contain the `latest` tag.
[INSERT SCREENSHOT: part3_step4_docker_hub_view.png]

### **12. Modifications done to containers after downloading**

This project was developed from scratch, so no existing containers were downloaded and modified. The `Dockerfile`s were created to containerize original source code. The primary modifications involved:

1.  **Base Image Selection**: Choosing lightweight and official base images (`python:3.11-slim`, `node:22-alpine`, `nginx:alpine`) to keep the final image sizes small and secure.
2.  **Multi-Stage Build (Frontend)**: Implementing a multi-stage build in the frontend `Dockerfile` was a key modification. This separates the build environment (with Node.js and `npm`) from the production environment (with Nginx), resulting in a much smaller and more secure final image that only contains the necessary static files and the web server.
3.  **Nginx Configuration**: A custom `nginx.conf` was added to the frontend container. This configuration is crucial for a Single-Page Application (SPA) as it redirects all routing requests to `index.html`, allowing the client-side React Router to handle them.

### **13. GitHub link / Docker Hub link of modified containers**

- **GitHub Repository**: `https://github.com/RadieNoice/TaskZen`
- **Docker Hub Repositories**:
  - Frontend: `https://hub.docker.com/r/[your-dockerhub-username]/taskzen-frontend`
  - Backend: `https://hub.docker.com/r/[your-dockerhub-username]/taskzen-backend`

### **14. Outcomes of your DA**

- Successfully created reproducible, isolated environments for both the frontend and backend services using Dockerfiles.
- Demonstrated the ability to build and run each service as a standalone Docker container.
- Orchestrated a multi-container application using Docker Compose, establishing a network bridge for inter-service communication.
- Implemented a production-ready pattern for serving a React application using a multi-stage build with Nginx.
- Successfully published the custom application images to Docker Hub, making them portable and easily distributable for deployment on any Docker-enabled host.
- Gained practical experience in a core DevOps workflow, from source code to a distributable containerized application.

### **15. Conclusion**

This project successfully demonstrated the end-to-end process of containerizing and orchestrating a full-stack application. By leveraging Docker, we transformed a complex development setup into a simple, portable, and reproducible set of images. Docker Compose further simplified the process, allowing the entire application stack to be managed with a single command. The final step of publishing to Docker Hub completes the workflow, enabling seamless distribution and deployment. This exercise underscores the power of containerization in modern software development, providing a robust foundation for building scalable and maintainable systems.

### **16. References and Acknowledgements**

- **Original Code**: The application source code is original work. No external GitHub repositories were cloned for the primary application logic.
- **Institutional Acknowledgement**: This work was completed as part of the curriculum for the Fall Semester 2025-26 at the School of Computer Science and Engineering (SCOPE), Vellore Institute of Technology (VIT). Course: `[Your Course Code and Name]`.
- **Tutorials and Resources**:
  - IITB Docker Tutorial: `[INSERT IITB DOCKER TUTORIAL LINK HERE]`
  - The official Docker documentation ([docs.docker.com](https://docs.docker.com/)) was an essential resource.
  - The FastAPI documentation ([fastapi.tiangolo.com](https://fastapi.tiangolo.com/)) provided guidance on application structure.
- **Personal Acknowledgements**: Special thanks to my family, friends, and course instructor for their support and guidance throughout this project.

---

### **Demo Script for DockerShowdown**

"Hello everyone. Today I'm demonstrating TaskZen, a full-stack application running entirely on Docker. With a single `docker-compose up` command, I've launched a React frontend, a Python backend, and connected them. Watch as I create a new task, and see it instantly appear—all powered by containerized services communicating seamlessly."

---

### **Notes for Instructors**

- **Original Work**: The React frontend and FastAPI backend source code are original creations for the TaskZen application. The `Dockerfile`s, `nginx.conf`, and `docker-compose.yml` files were written specifically for this project.
- **Downloaded and Modified**: The only downloaded components are the official base images from Docker Hub (`python`, `node`, `nginx`), which is standard practice. These base images were not modified themselves but were used as a foundation upon which the application layers were added.
