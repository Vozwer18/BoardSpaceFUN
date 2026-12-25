FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --chmod=644 package.json package-lock.json ./
RUN --mount=type=secret,id=extra_ca \
    if [ -f /run/secrets/extra_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/extra_ca; fi && \
    npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY --chmod=644 *.cjs *.js *.css index.html ./
COPY --chown=node:node database/*.sql ./database/
COPY --chown=node:node assets ./assets
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.cjs"]
