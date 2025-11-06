Step 1 — Pull images from Docker Hub

docker login 
docker pull n01c3/taskzen-frontend-v2:latest
docker pull n01c3/taskzen-backend-v2:latest


Step 2 — Verify images are downloaded
docker images

Step 3 — Create/verify your compose file

Make sure docker-compose-hub.yml is present in your project folder.

Step 4 — Run using Docker Compose

docker compose -f docker-compose-hub.yml up -d --build

Step 5 — Check running containers
docker ps

Step 6 — Logs (optional for demo)
docker compose logs -f

Step 7 — Stop the setup
docker compose -f docker-compose-hub.yml down