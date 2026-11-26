FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server.js pvp.js accounts.js ./
COPY index.html account.html account.js account-client.js styles.css theme-violet.css battle-vfx.css game.js sprite-animator.js music-manager.js systems-ui.js story-ui.js character-ui.js pvp-ui.js ./
COPY beta-updates.json ./
COPY assets/battle-stages ./assets/battle-stages
COPY assets/battle-vfx ./assets/battle-vfx
COPY assets/characters ./assets/characters
COPY assets/digieggs ./assets/digieggs
COPY assets/items ./assets/items
COPY assets/music ./assets/music
COPY assets/world-maps ./assets/world-maps
COPY assets/sheets_rebuilt ./assets/sheets_rebuilt
COPY assets/sprite-manifest.json assets/LICENSES.json ./assets/
COPY database/digimon_catalog.json ./database/digimon_catalog.json
COPY database/migrations ./database/migrations

USER node
EXPOSE 3000
CMD ["npm", "start"]
