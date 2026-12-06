# Hradní lobby (2D, Socket.io + Docker)

Jednoduchá 2D lobby vzhledem hradu, kde si hráči mohou vybírat hry. Žádná hra ještě není naprogramovaná — jen lobby a signalizace výběru přes Socket.io.

## Spuštění

### S Dockerem (doporučeno)
```bash
docker-compose up --build
```
Pak otevřít http://localhost:3000

### Bez Dockeru
```bash
npm install
npm start
```

## Co obsahuje
- Node.js + Express + Socket.io backend
- 2D canvasová vizualizace hradu s pochodněmi na krajích
- Tři kamenné desky pro výběr hry (Piškvorky, Pong, Šachy)
- Dockerfile a docker-compose.yml

Další hry se přidají snadno v `public/client.js` (pole `games`) a obsluze události `selectGame` v `server.js`.
