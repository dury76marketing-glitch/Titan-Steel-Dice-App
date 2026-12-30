FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY standalone/package*.json standalone/
RUN cd standalone && npm ci --include=dev --no-audit --no-fund --legacy-peer-deps
RUN ln -s standalone/node_modules node_modules
COPY package.json ./
COPY src src
COPY public public
COPY standalone standalone
RUN cd standalone && npm test && npm run build && npm prune --omit=dev --no-audit --no-fund --legacy-peer-deps
FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production VIEWS_DATA_DIR=/data
COPY --from=build /app/standalone/dist standalone/dist
COPY --from=build /app/standalone/server.js /app/standalone/sqlite-store.js /app/standalone/postgres-store.js /app/standalone/postgres-report.js /app/standalone/country.js standalone/
COPY --from=build /app/standalone/node_modules standalone/node_modules
COPY --from=build /app/src/analytics/model.js /app/src/analytics/server.js src/analytics/
COPY --from=build /app/src/game/battleIdentity.js src/game/
COPY --from=build /app/standalone/package.json standalone/package.json
RUN printf '{"type":"module","private":true}\n' > package.json
RUN mkdir -p /data && chown node:node /data
COPY --from=build /app/standalone/entrypoint.sh standalone/entrypoint.sh
RUN command -v runuser
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["sh","standalone/entrypoint.sh"]
