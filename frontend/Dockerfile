FROM node:20-alpine AS build

WORKDIR /app

ARG VITE_API_BASE_URL=http://localhost:8000
ARG VITE_ENABLE_MOCK_DATA=false

COPY frontend/package.json /app/package.json
COPY frontend/tsconfig.json /app/tsconfig.json
COPY frontend/tsconfig.app.json /app/tsconfig.app.json
COPY frontend/tsconfig.node.json /app/tsconfig.node.json
COPY frontend/postcss.config.js /app/postcss.config.js
COPY frontend/tailwind.config.ts /app/tailwind.config.ts
COPY frontend/vite.config.ts /app/vite.config.ts
COPY frontend/index.html /app/index.html
COPY frontend/eslint.config.js /app/eslint.config.js
COPY frontend/vitest.config.ts /app/vitest.config.ts
COPY frontend/src /app/src

RUN printf "VITE_API_BASE_URL=%s\nVITE_ENABLE_MOCK_DATA=%s\n" "$VITE_API_BASE_URL" "$VITE_ENABLE_MOCK_DATA" > /app/.env

RUN npm install
RUN npm run build

FROM nginx:1.27-alpine

COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
