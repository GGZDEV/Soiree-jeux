# Aucune compilation ni dépendance : Node sert app/ et garde les données dans /data.
FROM node:24-alpine
ENV NODE_ENV=production PORT=3000 DONNEES=/data
RUN mkdir /data && chown node:node /data
WORKDIR /site
USER node
EXPOSE 3000
CMD ["node", "serveur/serveur.mjs"]
COPY --chown=node:node serveur ./serveur
COPY --chown=node:node app ./app
