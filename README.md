# Backend API

Warstwowe REST API zbudowane w oparciu o **Node.js**, **Express** oraz **MongoDB (Mongoose)** z wykorzystaniem modułów ES (`ES Modules`). Aplikacja zarządza produktami, kategoriami, statusami zamówień oraz samymi zamówieniami wraz z wbudowaną walidacją przejść stanów (maszyna stanów jako enum).

## Technologie

* **Środowisko uruchomieniowe:** Node.js (ES Modules `"type": "module"`)
* **Framework:** Express.js
* **Baza danych:** MongoDB & Mongoose
* **Middleware:** `cors`, `dotenv`, `express.json()`

## Struktura projektu

```text
backend_app/
├── controllers/      # Obsługa żądań HTTP, walidacja parametrów i odpowiedzi
├── models/           # Schematy Mongoose (Category, Product, OrderStatus, Order)
├── repositories/     # Zapytania do bazy danych i populacja referencji
├── routes/           # Definicje tras Express (endpointy)
├── services/         # Logika biznesowa oraz maszyna stanów zamówień
├── .env              # Zmienne środowiskowe (ignorowane przez Git)
├── .gitignore        # Reguły ignorowania plików w Git
├── app.js            # Główny plik uruchomieniowy i konfiguracja middleware
├── package.json      # Zależności i skrypty startowe
└── seed.js           # Inicjalizacja bazy danych i przykładowe rekordy
```

## Uruchomienie projektu

### 1. Wymagania wstępne

* [Node.js](https://nodejs.org/) (zalecana wersja v20+)
* Uruchomiona instancja [MongoDB](https://www.mongodb.com/) (lokalnie w kontenerze Dockera)

### 2. Instalacja zależności

Sklonuj repozytorium i zainstaluj wymagane pakiety:

```bash
npm install
```

### 3. Zmienne środowiskowe

Utwórz plik `.env` w głównym katalogu projektu (`backend_app/`) zapisany w kodowaniu **UTF-8**:

```env
PORT=3000
MONGO_URI=mongodb://127.0.0.1:27017/sklep
FRONTEND_URL=http://localhost:5173
```

### 4. Uruchomienie kontenera dockerowego

Urochom kontener na porcie 27017 z latest obrazem mongo:

```bash
docker run -d -p 27017:27017 --name mongo mongo:latest
```

### 5. Uruchomienie serwera

Uruchom serwer w trybie deweloperskim (z automatycznym restartem po zmianie plików):

```bash
npm run dev
```

Podczas startu funkcja `seedDatabase()` automatycznie zasila bazę domyślnymi kategoriami, statusami zamówień, przykładowymi produktami oraz zamówieniami.

## Endpointy API

### Kategorie i statusy

* `GET /categories` — Pobranie listy wszystkich kategorii produktów
* `GET /orders-statuses` — Pobranie listy wszystkich dostępnych statusów zamówień

### Produkty

* `GET /products` — Pobranie listy wszystkich produktów
* `GET /products/:id` — Pobranie szczegółów pojedynczego produktu po identyfikatorze MongoDB `_id`
* `POST /products` — Dodanie nowego produktu

### Zamówienia

* `GET /orders` — Pobranie listy wszystkich zamówień (obsługuje filtrowanie przez parametry query: `?username=...` oraz `?status=<ObjectId>`)
* `GET /orders/:id` — Pobranie szczegółów pojedynczego zamówienia po identyfikatorze MongoDB `_id`
* `POST /orders` — Utworzenie nowego zamówienia
* `PATCH /orders/:id/status` — Zmiana statusu zamówienia (walidowana regułami maszyny stanów)

## Przejścia statusów zamówień

Zamówienia podlegają ścisłym regułom zmiany statusu:

* `NIEZATWIERDZONE` --> `ZATWIERDZONE` lub `ANULOWANE`
* `ZATWIERDZONE` --> `ZREALIZOWANE` lub `ANULOWANE`
* `ANULOWANE` / `ZREALIZOWANE` --> Stany końcowe (brak możliwości dalszej zmiany statusu)
