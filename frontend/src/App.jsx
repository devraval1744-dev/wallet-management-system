
import { useState, useEffect } from 'react';

function App() {
  const [name, setName] = useState('');
  const [balance, setBalance] = useState('');
  const [wallet, setWallet] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [amount, setAmount] = useState('');
  const [type, setType] = useState('CREDIT');
  const [description, setDescription] = useState('');
  const [transactions, setTransactions] = useState([]);
  const [transactionPage, setTransactionPage] = useState(1);
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');
  const limit = 10;
  const skip = (transactionPage - 1) * limit;
  const walletId = localStorage.getItem("walletId");

  // Fetch existing wallet
  useEffect(() => {
    if (walletId) {
      const fetchWallet = async () => {
        try {
          const response = await fetch(
            `https://wallet-management-system-mla8.vercel.app/wallet/${walletId}`
          );

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || "Wallet fetch failed");
          }

          setWallet(data);

        } catch (error) {
          console.log("Error:", error);
        }
      };

      fetchWallet();
    }
  }, []);


  // Fetch transactions when Page 2 opens
  useEffect(() => {
    if (currentPage === 2 && walletId) {
      const fetchTransactions = async () => {
        try {
          const response = await fetch(
            `https://wallet-management-system-mla8.vercel.app/transactions?walletId=${walletId}&skip=${skip}&limit=${limit}&sortBy=${sortBy}&sortOrder=${sortOrder}`
          );

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || "Transactions fetch failed");
          }

          setTransactions(data);

          console.log("Transactions:", data);

        } catch (error) {
          console.log("Transaction Fetch Error:", error);
        }
      };

      fetchTransactions();
    }
  }, [currentPage, walletId, transactionPage, sortBy, sortOrder]);


  // Create wallet
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch("https://wallet-management-system-mla8.vercel.app/setup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: name,
          balance: balance === '' ? 0 : Number(balance)
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Wallet creation failed");
      }

      localStorage.setItem("walletId", data.id);

      setWallet(data);

      console.log("Wallet Created:", data);

    } catch (error) {
      console.log("Error:", error);
    }
  };

  // Create transaction
  const handleTransaction = async (e) => {
    e.preventDefault();

    try {
      const transactionAmount =
        type === "CREDIT" ? Number(amount) : -Number(amount);

      const response = await fetch(
        `https://wallet-management-system-mla8.vercel.app/transact/${walletId}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            amount: transactionAmount,
            description: description
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Transaction failed");
      }

      setWallet((previousWallet) => ({
        ...previousWallet,
        balance: data.balance
      }));

      setAmount('');
      setDescription('');
      setType('CREDIT');

      console.log("Transaction Successful:", data);

    } catch (error) {
      console.log("Transaction Error:", error);
    }
  };


  // Export all transactions to CSV
  const handleExportCSV = async () => {
    try {
      let allTransactions = [];
      let currentSkip = 0;
      const exportLimit = 10;

      while (true) {
        const response = await fetch(
          `https://wallet-management-system-mla8.vercel.app/transactions?walletId=${walletId}&skip=${currentSkip}&limit=${exportLimit}&sortBy=${sortBy}&sortOrder=${sortOrder}`
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "CSV export failed");
        }

        allTransactions = [...allTransactions, ...data];

        if (data.length < exportLimit) {
          break;
        }

        currentSkip += exportLimit;
      }

      const headers = [
        "ID",
        "Wallet ID",
        "Amount",
        "Balance",
        "Description",
        "Date",
        "Type"
      ];

      const rows = allTransactions.map((transaction) => [
        transaction.id,
        transaction.walletId,
        transaction.amount,
        transaction.balance,
        transaction.description,
        transaction.date,
        transaction.type
      ]);

      const csvContent = [headers, ...rows]
        .map((row) =>
          row.map((value) =>
            `"${String(value ?? "").replace(/"/g, '""')}"`
          ).join(",")
        )
        .join("\n");

      const blob = new Blob([csvContent], {
        type: "text/csv;charset=utf-8;"
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `wallet-${walletId}-transactions.csv`;
      link.click();

      URL.revokeObjectURL(url);

      console.log("CSV Export Successful!");

    } catch (error) {
      console.log("CSV Export Error:", error);
    }
  };


  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>Wallet Management System</h1>
      </header>

      {/* Existing wallet details */}
      {wallet && currentPage === 1 && (
        <div className="wallet-summary">
          <h2>Welcome, {wallet.name}</h2>
          <h3>Current Balance: ₹{wallet.balance}</h3>
        </div>
      )}

      {/* Transaction form */}
      {wallet && currentPage === 1 && (
        <div className="transaction-card">
          <h2>Make a Transaction</h2>

          <form onSubmit={handleTransaction}>

            <div className="form-group">
              <label>Transaction Type</label>

              <div className="type-buttons">
                <button
                  type="button"
                  className={type === 'CREDIT' ? 'type-btn active-credit' : 'type-btn'}
                  onClick={() => setType('CREDIT')}
                >
                  Credit
                </button>

                <button
                  type="button"
                  className={type === 'DEBIT' ? 'type-btn active-debit' : 'type-btn'}
                  onClick={() => setType('DEBIT')}
                >
                  Debit
                </button>
              </div>

              <p className="selected-type">Selected Type: {type}</p>
            </div>

            <div className="form-group">
              <label>Amount</label>

              <input
                className="form-input"
                type="number"
                min="0.0001"
                step="0.0001"
                placeholder="Enter amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Description</label>

              <input
                className="form-input"
                type="text"
                placeholder="Enter description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="primary-btn">
              Submit Transaction
            </button>

          </form>


          <button
            type="button"
            className="secondary-btn"
            onClick={() => setCurrentPage(2)}
          >
            View Transactions
          </button>
        </div>
      )}



      {/* Page 2 - Wallet Transactions */}
      {wallet && currentPage === 2 && (
        <div className="transactions-page">

          {/* Page Header */}
          <div className="transactions-header">
            <div>
              <h2>Transaction History</h2>
              <p>View and manage all your wallet transactions.</p>
            </div>

            <button
              type="button"
              className="back-btn"
              onClick={() => setCurrentPage(1)}
            >
              ← Back to Wallet
            </button>
          </div>

          {/* Transactions Card */}
          <div className="transactions-card">

            {/* Sorting and Export Controls */}
            <div className="transactions-toolbar">
              <div className="sort-controls">

                <div className="sort-group">
                  <label>Sort By</label>
                  <select
                    className="sort-select"
                    value={sortBy}
                    onChange={(e) => {
                      setSortBy(e.target.value);
                      setTransactionPage(1);
                    }}
                  >
                    <option value="date">Date</option>
                    <option value="amount">Amount</option>
                  </select>
                </div>

                <div className="sort-group">
                  <label>Sort Order</label>
                  <select
                    className="sort-select"
                    value={sortOrder}
                    onChange={(e) => {
                      setSortOrder(e.target.value);
                      setTransactionPage(1);
                    }}
                  >
                    <option value="desc">Descending</option>
                    <option value="asc">Ascending</option>
                  </select>
                </div>

              </div>

              <button
                type="button"
                className="export-btn"
                onClick={handleExportCSV}
              >
                ↓ Export CSV
              </button>
            </div>

            {/* Transactions Table */}
            <div className="table-wrapper">
              <table className="transactions-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Amount</th>
                    <th>Balance</th>
                    <th>Description</th>
                    <th>Date</th>
                    <th>Type</th>
                  </tr>
                </thead>

                <tbody>
                  {transactions.length > 0 ? (
                    transactions.map((transaction) => (
                      <tr key={transaction.id}>
                        <td>#{transaction.id}</td>

                        <td className={
                          transaction.type === "CREDIT"
                            ? "credit-amount"
                            : "debit-amount"
                        }>
                          {transaction.amount}
                        </td>

                        <td>₹{transaction.balance}</td>

                        <td>{transaction.description}</td>

                        <td>
                          {new Date(transaction.date).toLocaleString()}
                        </td>

                        <td>
                          <span className={
                            transaction.type === "CREDIT"
                              ? "transaction-badge credit-badge"
                              : "transaction-badge debit-badge"
                          }>
                            {transaction.type}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6" className="empty-transactions">
                        No transactions found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="pagination">

              <span className="page-number">
                Page {transactionPage}
              </span>

              <div className="pagination-buttons">

                {transactionPage > 1 && (
                  <button
                    type="button"
                    className="pagination-btn"
                    onClick={() => setTransactionPage((prev) => prev - 1)}
                  >
                    ← Previous
                  </button>
                )}

                {transactions.length === limit && (
                  <button
                    type="button"
                    className="pagination-btn next-btn"
                    onClick={() => setTransactionPage((prev) => prev + 1)}
                  >
                    Next →
                  </button>
                )}

              </div>
            </div>

          </div>
        </div>
      )}



      {/* Create Wallet Form */}
      {!wallet && (
        <div className="create-wallet-card">
          <div className="wallet-icon">₹</div>

          <h2>Create Your Wallet</h2>

          <p className="wallet-subtitle">
            Get started by creating your personal wallet.
          </p>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>User Name</label>

              <input
                className="form-input"
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Initial Balance (Optional)</label>

              <input
                className="form-input"
                type="number"
                min="0"
                step="0.0001"
                placeholder="Enter initial balance"
                value={balance}
                onChange={(e) => setBalance(e.target.value)}
              />
            </div>

            <button type="submit" className="primary-btn">
              Create Wallet
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
export default App;
