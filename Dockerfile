# -----------------------------
# Stage 1 - Build
# -----------------------------
FROM node:22-alpine AS builder

WORKDIR /app

# Copy dependency definitions
COPY package.json package-lock.json ./

# Install all dependencies (including iron-session)
RUN npm install

# Copy all source code
COPY . .

# Build the Next.js app with standalone output
RUN npm run build

# -----------------------------
# Stage 2 - Production
# -----------------------------
FROM node:22-alpine

WORKDIR /app

# Copy standalone server and static files only
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

# If using .env, uncomment the next line (less secure)
# COPY .env .env

# Expose app port
EXPOSE 3000

# Run the Next.js standalone server
CMD ["node", "server.js"]

