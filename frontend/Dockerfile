FROM node:20-slim

WORKDIR /app

# Install dependencies first (cached unless package files change).
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

EXPOSE 5173

# Vite dev server; --host makes it reachable from outside the container.
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
