FROM node:24-alpine

ARG APP
ENV APP=${APP}
ENV NODE_ENV=production

RUN corepack enable && corepack prepare pnpm@11.19.0 --activate

WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter "${APP}..." build

CMD ["sh", "-c", "pnpm --filter \"$APP\" start"]
