# Backend API — Sklep

Warstwowe REST API zbudowane w oparciu o **Node.js**, **Express** oraz **MongoDB (Mongoose)** z wykorzystaniem modułów ES (`ES Modules`). Aplikacja zarządza produktami, kategoriami, statusami zamówień oraz samymi zamówieniami wraz z pełną walidacją danych po stronie serwera, maszyną stanów zamówień oraz obsługą błędów zgodną ze standardem **RFC 9457** (`application/problem+json`).

## Technologie

- **Środowisko uruchomieniowe:** Node.js (ES Modules `"type": "module"`)
- **Framework:** Express.js
- **Baza danych:** MongoDB & Mongoose
- **Obsługa HTTP i błędów:** `cors`, `dotenv`, `http-status-codes`, RFC 9457 (`application/problem+json`)
- **Testy automatyczne:** `node:test`, `supertest`, `mongodb-memory-server`

## Struktura projektu

```text
backend_app/
├── controllers/      # Obsługa żądań i odpowiedzi HTTP
├── models/           # Schematy Mongoose i reguły walidacji (Category, Product, OrderStatus, Order)
├── repositories/     # Operacje dostępu do bazy danych i populacja referencji
├── routes/           # Definicje tras Express (endpointy)
├── scripts/          # Skrypty pomocnicze (seed.js — idempotentna inicjalizacja słowników)
├── services/         # Logika biznesowa oraz maszyna stanów zamówień
├── tests/            # Testy integracyjne HTTP (api.test.js)
├── utils/            # Obsługa błędów RFC 9457 (AppError, sendProblem, handleError)
├── .env              # Zmienne środowiskowe (ignorowane przez Git)
├── .env.example      # Szablon zmiennych środowiskowych
├── .gitignore        # Reguły ignorowania plików w Git
├── app.js            # Konfiguracja aplikacji Express, tras i middleware błędów
├── package.json      # Zależności i skrypty uruchomieniowe
└── server.js         # Punkt startowy serwera (połączenie z MongoDB, seed, nasłuch HTTP)
```

## Uruchomienie projektu

### 1. Wymagania wstępne

- [Node.js](https://nodejs.org/) (zalecana wersja v20+)
- Uruchomiona instancja [MongoDB](https://www.mongodb.com/) (lokalnie lub w kontenerze Dockera)

### 2. Instalacja zależności

Sklonuj repozytorium i zainstaluj wymagane pakiety:

```bash
npm install
```

### 3. Zmienne środowiskowe

Skopiuj plik `.env.example` do `.env` w głównym katalogu projektu (`backend_app/`) w kodowaniu **UTF-8** i uzupełnij wartości:

```env
PORT=3000
MONGO_URI=mongodb://127.0.0.1:27017/sklep
```

### 4. Inicjalizacja słowników bazy danych

Możesz zainicjalizować kolekcje `Category` oraz `OrderStatus` ręcznie poleceniem:

```bash
npm run seed
```

Skrypt jest idempotentny (nie tworzy duplikatów przy ponownym uruchomieniu). Funkcja `seedDatabase()` uruchamia się również automatycznie podczas startu serwera.

### 5. Uruchomienie serwera

Uruchom serwer produkcyjnie lub w trybie deweloperskim:

```bash
npm start
# lub z automatycznym restartem po zmianie plików:
npm run dev
```

### 6. Uruchomienie testów automatycznych

Testy integracyjne HTTP korzystają z izolowanej bazy MongoDB w pamięci RAM (`mongodb-memory-server`), dzięki czemu są w pełni powtarzalne i nie modyfikują danych deweloperskich:

```bash
npm test
```

## Endpointy API

### Kategorie i statusy

- `GET /categories` — Pobranie listy wszystkich kategorii produktów
- `GET /orders-statuses` — Pobranie listy wszystkich dostępnych statusów zamówień

### Produkty

- `GET /products` — Pobranie listy wszystkich produktów
- `GET /products/:id` — Pobranie szczegółów pojedynczego produktu po identyfikatorze MongoDB `_id`
- `POST /products` — Dodanie nowego produktu (wymaga m.in. `price > 0`, `weight > 0` oraz istniejącego `category`)
- `PATCH /products/:id` — Częściowa aktualizacja danych produktu (nie wpływa na ceny w złożonych wcześniej zamówieniach)

### Zamówienia

- `GET /orders` — Pobranie listy wszystkich zamówień (obsługuje filtrowanie: `?username=...` oraz `?status=<ObjectId>`)
- `GET /orders/:id` — Pobranie szczegółów pojedynczego zamówienia wraz z zamrożonymi cenami zakupu i polem `totalPrice`
- `POST /orders` — Utworzenie nowego zamówienia (domyślnie otrzymuje status `Niezatwierdzone`)
- `PATCH /orders/:id/status` — Zmiana statusu zamówienia na podstawie pola `statusId` w ciele żądania (`{ "statusId": "<ObjectId>" }`)

## Przejścia statusów zamówień

Zamówienia podlegają ścisłym regułom maszyny stanów:

- `Niezatwierdzone` --> `Zatwierdzone` lub `Anulowane`
- `Zatwierdzone` --> `Zrealizowane` lub `Anulowane`
- `Anulowane` / `Zrealizowane` --> Stany końcowe (brak możliwości dalszej zmiany statusu)

Przejście zamówienia w stan `Zatwierdzone` automatycznie zapisuje datę zatwierdzenia (`approvalDate`).

## Format błędów (RFC 9457)

Wszystkie błędy API zwracane są z nagłówkiem `Content-Type: application/problem+json` oraz polami `type`, `title`, `status` i `detail`:

- `400 Bad Request` — Nieprawidłowa składnia JSON lub błędny format identyfikatora `_id`
- `404 Not Found` — Nie znaleziono zasobu lub ścieżki URL
- `409 Conflict` — Niedozwolone przejście statusu w maszynie stanów zamówienia
- `422 Unprocessable Content` — Błędy walidacji danych wejściowych (szczegóły w obiekcie `errors`)
- `500 Internal Server Error` — Nieoczekiwany błąd wewnętrzny serwera