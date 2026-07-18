FROM node:22-alpine

WORKDIR /app

COPY frontend/package.json frontend/package-lock.json ./
COPY frontend/app/package.json ./app/
RUN npm ci

COPY frontend/app/ ./
COPY frontend/shared/ ../shared/
COPY frontend/public/ ./public/

EXPOSE 5173

CMD ["npm", "run", "dev"]