# The landing page (site/) for CapRover: static files behind nginx. The extension itself is not part of this image.
FROM node:26-slim AS build
WORKDIR /repo
COPY package.json package-lock.json ./
# no install scripts: they only prepare the extension's toolchain
RUN npm ci --ignore-scripts
COPY site ./site
COPY src ./src
RUN npm run site:build

FROM nginx:1.29-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/dist-site /usr/share/nginx/html
EXPOSE 80
