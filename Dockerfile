FROM node:20
WORKDIR /app
COPY package*.json ./
RUN npm install
RUN npx puppeteer browsers install chrome@stable
COPY . .
CMD ["node", "bot.js"]
