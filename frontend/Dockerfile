# Dockerfile

# Stage 1: Build the React app
FROM node:24-alpine AS build

# Set working directory
WORKDIR /app

# Install dependencies
COPY package.json package-lock.json ./
RUN npm ci

# Copy the rest of the app's code
COPY . .

# Build the app
RUN npm run build

# Stage 2: Serve the React app with nginx
FROM nginx:alpine

# Copy the build output to nginx's html directory
COPY --from=build /app/dist /usr/share/nginx/html

# Copy custom nginx configuration
COPY nginx.conf /etc/nginx/nginx.conf

# Copy the env-config.js to the nginx html directory
COPY public/env-config.js /usr/share/nginx/html/env-config.js

# Copy the entrypoint script
COPY entrypoint.sh /

# Make the entrypoint script executable. Built on Windows, it can have Windows line endings, and
# Linux can't start it with those.
RUN sed -i 's/\r$//' /entrypoint.sh && chmod +x /entrypoint.sh

# Set the entrypoint
ENTRYPOINT ["/entrypoint.sh"]

# Expose port 80
EXPOSE 80

# Command to run nginx
CMD ["nginx", "-g", "daemon off;"]
