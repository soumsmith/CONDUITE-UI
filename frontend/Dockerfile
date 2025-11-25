# Fetching the latest node image on Alpine Linux
FROM node:alpine AS builder

# Install required dependencies for building
RUN apk add --no-cache git openssh python3 make g++

# Setting up the work directory
WORKDIR /app

# Copying package.json and yarn.lock to install dependencies
COPY package.json yarn.lock ./

# Installing ALL dependencies (including devDependencies for build)
RUN yarn install --frozen-lockfile

# Copying all the files in our project
COPY . .

# Set NODE_ENV for production build
ENV NODE_ENV=production

# Set production environment variables for Vite
ENV VITE_API_URL=https://api-conduite.pouls-scolaire.net/api

# Building our application
RUN yarn build


# Fetching nginx Alpine image (plus léger)
FROM nginx:alpine

# Removing default nginx config
RUN rm /etc/nginx/conf.d/default.conf

# Copying built assets from builder
COPY --from=builder /app/dist /usr/share/nginx/html

# Copying our nginx.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose only port 80
EXPOSE 80

# Healthcheck
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost/ || exit 1

# Start nginx
CMD ["nginx", "-g", "daemon off;"]