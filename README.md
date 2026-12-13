# Wallet Management System

A full-stack Wallet Management System built using React.js, Node.js, Express.js, and MySQL.

The application supports wallet creation, credit and debit transactions, wallet balance management, transaction history, pagination, sorting, and CSV export.

## Live Demo

- **Frontend:** https://wallet-management-system-two.vercel.app/
- **Backend API:** https://wallet-management-system-mla8.vercel.app/

## Technologies Used

### Frontend
- React.js
- Vite
- CSS

### Backend
- Node.js
- Express.js
- MySQL
- mysql2
- Decimal.js
- Nodemon

### Deployment
- Vercel – Frontend and Backend
- Railway – MySQL Database

## Project Structure

```text
wallet-management-system/
├── backend/
│   ├── db.js
│   ├── server.js
│   ├── package.json
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   └── package.json
└── README.md
```

## Database Setup

1. Install and start MySQL.
2. Create a database named `wallet_management`.
3. Create the following tables.

### Wallets Table

| Column | Type |
|---|---|
| id | BIGINT, Primary Key, Auto Increment |
| name | VARCHAR(100) |
| balance | DECIMAL(19,4) |
| created_at | DATETIME |

### Transactions Table

| Column | Type |
|---|---|
| id | BIGINT, Primary Key, Auto Increment |
| wallet_id | BIGINT, Foreign Key |
| amount | DECIMAL(19,4) |
| balance | DECIMAL(19,4) |
| description | VARCHAR(255) |
| type | ENUM('CREDIT', 'DEBIT') |
| created_at | DATETIME |

## Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file inside the backend directory:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=wallet_management
```

Start the backend development server:

```bash
npm run dev
```

Backend runs at:

`http://localhost:5001`

## Frontend Setup

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the frontend development server:

```bash
npm run dev
```

Frontend runs at:

`http://localhost:5173`

## API Documentation

### Base URL

**Local:**
`http://localhost:5001`

**Production:**
`https://wallet-management-system-mla8.vercel.app`

### 1. Initialize Wallet

**Endpoint:** `POST /setup`

Creates a new wallet with an initial balance.

**Request Body:**

```json
{
  "balance": 20,
  "name": "Wallet A"
}
```

**Response:**

```json
{
  "id": 1,
  "balance": "20.0000",
  "transactionId": 1,
  "name": "Wallet A",
  "date": "2026-12-13T10:00:00.000Z"
}
```

An initial transaction is also created with description `Setup` and type `CREDIT`.

### 2. Credit / Debit Transaction

**Endpoint:** `POST /transact/:walletId`

Adds or deducts an amount from the wallet.

**Request Body for Credit:**

```json
{
  "amount": 5,
  "description": "Recharge"
}
```

**Request Body for Debit:**

```json
{
  "amount": -5,
  "description": "Payment"
}
```

**Response:**

```json
{
  "balance": "20.0000",
  "transactionId": 2
}
```

Positive amounts represent CREDIT transactions, while negative amounts represent DEBIT transactions.

### 3. Fetch Transactions

**Endpoint:** `GET /transactions?walletId={walletId}&skip={skip}&limit={limit}`

Fetches wallet transactions with pagination.

**Example:**

```text
GET /transactions?walletId=1&skip=0&limit=10
```

**Response:**

```json
[
  {
    "id": 2,
    "walletId": 1,
    "amount": "-5.0000",
    "balance": "15.0000",
    "description": "Payment",
    "date": "2026-12-13T10:10:00.000Z",
    "type": "DEBIT"
  }
]
```

The API also supports sorting by date and amount using `sortBy` and `sortOrder` query parameters.

### 4. Get Wallet Details

**Endpoint:** `GET /wallet/:id`

Fetches wallet details using the wallet ID.

**Example:**

```text
GET /wallet/1
```

**Response:**

```json
{
  "id": 1,
  "balance": "20.0000",
  "name": "Wallet A",
  "date": "2026-12-13T10:00:00.000Z"
}
```

## Implementation Details

### 1. Wallet Management
- Users can create a wallet with a name and optional initial balance.
- Wallet ID is stored in browser localStorage.
- Existing wallet details are fetched using the saved wallet ID.

### 2. Credit and Debit Transactions
- Positive amounts are treated as CREDIT.
- Negative amounts are treated as DEBIT.
- Each transaction stores the wallet ID, amount, description, transaction type, and balance after the transaction.

### 3. Precision Handling
- MySQL DECIMAL(19,4) is used for wallet balances and transaction amounts.
- Decimal.js is used for decimal arithmetic to handle monetary calculations accurately.

### 4. Race Condition Handling
- MySQL transactions are used while processing wallet transactions.
- `SELECT ... FOR UPDATE` locks the wallet row during balance updates to prevent concurrent transaction conflicts.

### 5. Transaction History
- Transactions are displayed in a paginated table.
- Transactions can be sorted by date and amount.
- All transactions can be exported to a CSV file.

## Frontend Pages

### Page 1 – Wallet Dashboard
- Create a wallet.
- View wallet name and current balance.
- Perform credit and debit transactions.
- Navigate to the transactions page.

### Page 2 – Wallet Transactions
- View transaction history.
- Paginate transactions.
- Sort by date and amount.
- Export all transactions to CSV.

## Deployment

The application is deployed using Vercel and Railway.

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Vercel |
| MySQL Database | Railway |

### Live Links

- **Frontend:** https://wallet-management-system-two.vercel.app/
- **Backend API:** https://wallet-management-system-mla8.vercel.app/

### Production API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/setup` | Create a new wallet |
| POST | `/transact/:walletId` | Perform credit or debit transaction |
| GET | `/transactions` | Fetch paginated and sorted transactions |
| GET | `/wallet/:id` | Fetch wallet details |

Database credentials are configured using environment variables and are not included in the GitHub repository.

## Author

**Dev Raval**