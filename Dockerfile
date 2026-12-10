FROM node:20-slim
RUN apt-get update && apt-get install -y git
WORKDIR /app
COPY package*.json ./
RUN rm -f package-lock.json && npm install --legacy-peer-deps
COPY . .
CMD ["node", "bot.js"]
