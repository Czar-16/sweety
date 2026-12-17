FROM node:24-bookworm-slim AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
COPY client/package.json client/package.json
COPY server/package.json server/package.json
COPY shared/package.json shared/package.json

FROM dependencies AS frontend
RUN npm ci
COPY client client
COPY shared shared
RUN npm run build

FROM dependencies AS runtime
ENV NODE_ENV=production
RUN npm ci --omit=dev --workspace=server --workspace=shared --include-workspace-root=false
COPY --from=frontend /app/client/dist client/dist
COPY server/src server/src
COPY server/migrations server/migrations
COPY server/seeds server/seeds
COPY shared shared
USER node
EXPOSE 3000
CMD ["sh", "-c", "node server/src/migrate.js && exec node server/src/index.js"]
