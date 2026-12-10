FROM node:20-slim
WORKDIR /app
COPY package*.json ./
RUN rm -f package-lock.json && npm install
COPY . .
CMD ["node", "bot.js"]
