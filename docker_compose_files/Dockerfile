FROM node:18-alpine
WORKDIR /app
COPY package-lock.json ./
RUN npm install || true
COPY core/application/app.js ./
COPY core/application/app.ts ./
COPY core/application/agent ./agent
COPY core/application/splitter ./splitter
COPY core/application/target_1 ./target_1
COPY core/application/target_2 ./target_2
CMD ["node", "app.js"]