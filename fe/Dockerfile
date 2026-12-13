FROM node:26 AS bs

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

RUN npm run build

FROM nginx:latest AS ps

RUN mkdir /app

COPY --from=bs /app/dist /app