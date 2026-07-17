FROM node:22-alpine

WORKDIR /app

COPY frontend/app/package.json frontend/app/package-lock.json ./
RUN npm ci

COPY frontend/app/ ./
COPY frontend/shared/ ../shared/
COPY frontend/public/ ./public/

EXPOSE 5173

CMD ["npm", "run", "dev"]