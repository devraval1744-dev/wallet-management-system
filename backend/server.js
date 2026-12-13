const db = require("./db");
const express = require("express");
const Decimal = require("decimal.js");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.send("Wallet Management API is running!");
});




app.post("/setup", async (req, res) => {

    const { balance, name } = req.body;

    // If initial balance is not provided, use 0
    const openingBalance = balance === undefined ? 0 : balance;

    // Convert balance into Decimal and validate
    let initialBalance;

    try {
        initialBalance = new Decimal(openingBalance);
    } catch (err) {
        return res.status(400).json({
            message: "Invalid initial balance"
        });
    }

    // Check whether balance is a valid number
    if (!initialBalance.isFinite()) {
        return res.status(400).json({
            message: "Balance must be a valid number"
        });
    }

    // Check maximum 4 decimal places
    if (initialBalance.decimalPlaces() > 4) {
        return res.status(400).json({
            message: "Balance cannot have more than 4 decimal places"
        });
    }

    let connection;

    try {

        // Get a dedicated connection from the pool
        connection = await db.getConnection();

        // Start database transaction
        await connection.beginTransaction();

        // 1. Create wallet
        const [walletResult] = await connection.execute(
            "INSERT INTO wallets (name, balance) VALUES (?, ?)",
            [name, initialBalance.toFixed(4)]
        );

        const walletId = walletResult.insertId;

        // 2. Create initial transaction
        const [transactionResult] = await connection.execute(
            `INSERT INTO transactions
            (wallet_id, amount, balance, description, type)
            VALUES (?, ?, ?, ?, ?)`,
            [
                walletId,
                initialBalance.toFixed(4),
                initialBalance.toFixed(4),
                "Setup",
                "CREDIT"
            ]
        );

        // Save both operations
        await connection.commit();

        res.status(200).json({
            id: walletId,
            balance: initialBalance.toFixed(4),
            transactionId: transactionResult.insertId,
            name: name,
            date: new Date()
        });

    } catch (err) {

        if (connection) {
            await connection.rollback();
        }

        res.status(500).json({
            message: "Wallet setup failed",
            error: err.message
        });

    } finally {

        // Return connection to the pool
        if (connection) {
            connection.release();
        }
    }
});




app.post("/transact/:walletId", async (req, res) => {

    // Get wallet ID from URL
    const walletId = req.params.walletId;

    // Get amount and description from request body
    const { amount, description } = req.body;

    // Convert amount into Decimal
    const transactionAmount = new Decimal(amount);

    // Check decimal places
    console.log("Decimal places:", transactionAmount.decimalPlaces());

    // Reject amount with more than 4 decimal places
    if (transactionAmount.decimalPlaces() > 4) {
        return res.status(400).json({
            message: "Amount cannot have more than 4 decimal places"
        });
    }

    let connection;

    try {

        // Get a dedicated connection from the pool
        connection = await db.getConnection();

        // Start database transaction
        await connection.beginTransaction();

        // Find wallet and lock its row
        const [walletRows] = await connection.execute(
            "SELECT balance FROM wallets WHERE id = ? FOR UPDATE",
            [walletId]
        );

        // Check whether wallet exists
        if (walletRows.length === 0) {

            await connection.rollback();

            return res.status(404).json({
                message: "Wallet not found"
            });
        }

        // Get current wallet balance using Decimal
        const currentBalance = new Decimal(walletRows[0].balance);

        // Convert transaction amount into Decimal
        const transactionAmount = new Decimal(amount);

        // Calculate new wallet balance
        const newBalance = currentBalance.plus(transactionAmount);

        // Update wallet balance in database
        await connection.execute(
            "UPDATE wallets SET balance = ? WHERE id = ?",
            [newBalance.toFixed(4), walletId]
        );

        // Determine transaction type
        const type = transactionAmount.greaterThan(0) ? "CREDIT" : "DEBIT";

        // Insert transaction record
        const [transactionResult] = await connection.execute(
            `INSERT INTO transactions
            (wallet_id, amount, balance, description, type)
            VALUES (?, ?, ?, ?, ?)`,
            [
                walletId,
                transactionAmount.toFixed(4),
                newBalance.toFixed(4),
                description,
                type
            ]
        );

        // Save all database changes
        await connection.commit();

        // Send success response
        res.status(200).json({
            balance: newBalance.toFixed(4),
            transactionId: transactionResult.insertId
        });

    } catch (err) {

        if (connection) {
            await connection.rollback();
        }

        res.status(500).json({
            message: "Transaction failed",
            error: err.message
        });

    } finally {

        // Return connection to the pool
        if (connection) {
            connection.release();
        }
    }
});


app.get("/wallet/:id", async (req, res) => {

    const walletId = req.params.id;

    try {

        const [walletRows] = await db.execute(
            "SELECT * FROM wallets WHERE id = ?",
            [walletId]
        );

        if (walletRows.length === 0) {
            return res.status(404).json({
                message: "Wallet not found"
            });
        }

        const wallet = walletRows[0];

        res.status(200).json({
            id: wallet.id,
            balance: wallet.balance,
            name: wallet.name,
            date: wallet.created_at
        });

    } catch (err) {

        res.status(500).json({
            message: "Failed to fetch wallet",
            error: err.message
        });

    }
});


app.get("/transactions", async (req, res) => {

    // Get query parameters
    const walletId = req.query.walletId;
    const skip = Number(req.query.skip);
    const limit = Number(req.query.limit);

    // Get sorting parameters
    const sortBy = req.query.sortBy || "date";
    const sortOrder = req.query.sortOrder || "desc";

    // Allow only valid column names
    const sortColumn = {
        date: "created_at",
        amount: "amount"
    };

    // Validate sorting parameters
    const column = sortColumn[sortBy] || "created_at";
    const order = sortOrder === "asc" ? "ASC" : "DESC";

    try {

        // Fetch sorted and paginated transactions
        const [transactions] = await db.execute(
            `SELECT * FROM transactions
             WHERE wallet_id = ?
             ORDER BY ${column} ${order}, id DESC
             LIMIT ? OFFSET ?`,
            [walletId, limit, skip]
        );

        // Convert database data into required format
        const formattedTransactions = transactions.map((transaction) => ({
            id: transaction.id,
            walletId: transaction.wallet_id,
            amount: transaction.amount,
            balance: transaction.balance,
            description: transaction.description,
            date: transaction.created_at,
            type: transaction.type
        }));

        // Send response
        res.status(200).json(formattedTransactions);

    } catch (err) {

        res.status(500).json({
            message: "Failed to fetch transactions",
            error: err.message
        });

    }
});


const PORT = 5001;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});