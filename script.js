
// ===================================
// PENNYTRACK - INCOME & EXPENSE TRACKER
// ===================================

// DOM Elements
const form = document.getElementById("transactionForm");
const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const transactionList = document.getElementById("transactionList");
const totalIncome = document.getElementById("totalIncome");
const totalExpense = document.getElementById("totalExpense");
const balance = document.getElementById("balance");

const errorMessage = document.getElementById("errorMessage");
const submitBtn = document.getElementById("submitBtn");
const formTitle = document.getElementById("formTitle");
const cancelEdit = document.getElementById("cancelEdit");
const filterType = document.getElementById("filterType");

const themeBtn = document.getElementById("themeBtn");
const exportBtn = document.getElementById("exportBtn");

// Application State
let transactions = [];

try {
    const savedData = JSON.parse(
        localStorage.getItem("pennyTrackData")
    );

    transactions = Array.isArray(savedData) ? savedData : [];
} catch (error) {
    transactions = [];
}

let editingId = null;


// ===================================
// HELPER FUNCTIONS
// ===================================

// Format amount into Indian currency
const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2
    }).format(amount);
};

// Generate unique ID
const generateId = () => {
    return crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`;
};

// Save transactions to LocalStorage
const saveTransactions = () => {
    localStorage.setItem(
        "pennyTrackData",
        JSON.stringify(transactions)
    );
};

// Reset the form
const resetForm = () => {
    form.reset();

    dateInput.value = new Date()
        .toISOString()
        .split("T")[0];

    errorMessage.textContent = "";

    editingId = null;

    formTitle.textContent = "Add Transaction";
    submitBtn.textContent = "+ Add Transaction";

    cancelEdit.hidden = true;
};


// ===================================
// ADD / UPDATE TRANSACTION
// ===================================

form.addEventListener("submit", (event) => {

    event.preventDefault();

    const description = descriptionInput.value.trim();
    const amount = Number(amountInput.value);
    const type = typeInput.value;
    const category = categoryInput.value;
    const date = dateInput.value;

    // Input validation
    if (
        !description ||
        !amountInput.value.trim() ||
        !category ||
        !date
    ) {
        errorMessage.textContent =
            "Please fill in all the required fields.";
        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        errorMessage.textContent =
            "Please enter a valid positive amount.";
        return;
    }

    if (!["income", "expense"].includes(type)) {
        errorMessage.textContent =
            "Please select a valid transaction type.";
        return;
    }

    const selectedDate = new Date(`${date}T00:00:00`);

    if (
        Number.isNaN(selectedDate.getTime()) ||
        date > new Date().toISOString().split("T")[0]
    ) {
        errorMessage.textContent =
            "Please select a valid date.";
        return;
    }

    const transactionData = {
        description,
        amount,
        type,
        category,
        date
    };

    if (editingId !== null) {

        // Update existing transaction
        transactions = transactions.map((item) =>
            item.id === editingId
                ? { ...item, ...transactionData }
                : item
        );

    } else {

        // Add new transaction
        const newTransaction = {
            id: generateId(),
            ...transactionData
        };

        transactions.unshift(newTransaction);
    }

    saveTransactions();
    updateDashboard();
    resetForm();

});


// ===================================
// DISPLAY TRANSACTIONS
// ===================================

const displayTransactions = () => {

    transactionList.replaceChildren();

    const selectedFilter = filterType.value;

    const filteredTransactions = transactions
        .filter((item) =>
            selectedFilter === "all" ||
            item.type === selectedFilter
        )
        .sort((a, b) => b.date.localeCompare(a.date));

    if (filteredTransactions.length === 0) {

        const emptyState = document.createElement("div");
        emptyState.className = "empty-state";

        const icon = document.createElement("span");
        icon.textContent = "📊";

        const heading = document.createElement("h3");
        heading.textContent = transactions.length === 0
            ? "No transactions yet!"
            : "No matching transactions";

        const message = document.createElement("p");
        message.textContent = transactions.length === 0
            ? "Start by adding your first income or expense."
            : "Try selecting a different filter.";

        emptyState.append(icon, heading, message);
        transactionList.appendChild(emptyState);

        return;
    }

    filteredTransactions.forEach((item) => {

        const row = document.createElement("article");
        row.className = "transaction-item";

        // Transaction information
        const info = document.createElement("div");
        info.className = "transaction-info";

        const icon = document.createElement("div");
        icon.className = `transaction-icon ${item.type}`;
        icon.textContent = item.type === "income" ? "↗" : "↘";

        const details = document.createElement("div");

        const title = document.createElement("h3");
        title.textContent = item.description;

        const subtitle = document.createElement("p");
        subtitle.textContent =
            `${item.category} • ${item.date}`;

        details.append(title, subtitle);
        info.append(icon, details);

        // Transaction amount
        const actions = document.createElement("div");
        actions.className = "transaction-actions";

        const amount = document.createElement("span");

        amount.className = `transaction-amount ${item.type}`;

        amount.textContent =
            `${item.type === "income" ? "+" : "-"}${formatCurrency(item.amount)}`;

        // Edit button
        const editBtn = document.createElement("button");

        editBtn.className = "action-btn";
        editBtn.textContent = "✎";
        editBtn.type = "button";
        editBtn.title = "Edit transaction";
        editBtn.setAttribute("aria-label", `Edit ${item.description}`);

        editBtn.addEventListener("click", () => {
            editTransaction(item.id);
        });

        // Delete button
        const deleteBtn = document.createElement("button");

        deleteBtn.className = "action-btn";
        deleteBtn.textContent = "🗑";
        deleteBtn.type = "button";
        deleteBtn.title = "Delete transaction";
        deleteBtn.setAttribute(
            "aria-label",
            `Delete ${item.description}`
        );

        deleteBtn.addEventListener("click", () => {
            deleteTransaction(item.id);
        });

        actions.append(amount, editBtn, deleteBtn);
        row.append(info, actions);

        transactionList.appendChild(row);

    });

};


// ===================================
// UPDATE DASHBOARD
// ===================================

const updateDashboard = () => {

    // Calculate total income
    const income = transactions
        .filter((item) => item.type === "income")
        .reduce((total, item) => total + item.amount, 0);

    // Calculate total expenses
    const expenses = transactions
        .filter((item) => item.type === "expense")
        .reduce((total, item) => total + item.amount, 0);

    // Calculate available balance
    const currentBalance = income - expenses;

    totalIncome.textContent = formatCurrency(income);
    totalExpense.textContent = formatCurrency(expenses);
    balance.textContent = formatCurrency(currentBalance);

    // Save and refresh
    saveTransactions();
    displayTransactions();

};


// ===================================
// EDIT TRANSACTION
// ===================================

const editTransaction = (id) => {

    const selected = transactions.find(
        (item) => item.id === id
    );

    if (!selected) return;

    editingId = id;

    descriptionInput.value = selected.description;
    amountInput.value = selected.amount;
    typeInput.value = selected.type;
    categoryInput.value = selected.category;
    dateInput.value = selected.date;

    formTitle.textContent = "Edit Transaction";
    submitBtn.textContent = "Update Transaction";

    cancelEdit.hidden = false;

    errorMessage.textContent = "";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

};


// ===================================
// DELETE TRANSACTION
// ===================================

const deleteTransaction = (id) => {

    const confirmed = window.confirm(
        "Are you sure you want to delete this transaction?"
    );

    if (!confirmed) return;

    transactions = transactions.filter(
        (item) => item.id !== id
    );

    if (editingId === id) {
        resetForm();
    }

    updateDashboard();

};


// ===================================
// FILTER TRANSACTIONS
// ===================================

filterType.addEventListener("change", () => {
    displayTransactions();
});


// ===================================
// CANCEL EDITING
// ===================================

cancelEdit.addEventListener("click", resetForm);


// ===================================
// DARK / LIGHT MODE
// ===================================

themeBtn.addEventListener("click", () => {

    document.body.classList.toggle("dark");

    const isDark = document.body.classList.contains("dark");

    themeBtn.textContent = isDark ? "☀" : "☾";

    localStorage.setItem(
        "pennyTrackTheme",
        isDark ? "dark" : "light"
    );

});

// Restore saved theme
const savedTheme = localStorage.getItem("pennyTrackTheme");

if (savedTheme === "dark") {
    document.body.classList.add("dark");
    themeBtn.textContent = "☀";
}


// ===================================
// EXPORT TRANSACTIONS AS CSV
// ===================================

exportBtn.addEventListener("click", () => {

    if (transactions.length === 0) {
        alert("No transactions available to export!");
        return;
    }

    const headings = [
        "Description",
        "Amount",
        "Type",
        "Category",
        "Date"
    ];

    const escapeCSV = (value) => {
        let safeValue = String(value);

        if (/^[=+\-@\t\r]/.test(safeValue)) {
            safeValue = "'" + safeValue;
        }

        return `"${safeValue.replace(/"/g, '""')}"`;
    };

    const rows = transactions.map((item) => [
        item.description,
        item.amount,
        item.type,
        item.category,
        item.date
    ]);

    const csvContent = [
        headings,
        ...rows
    ]
        .map((row) => row.map(escapeCSV).join(","))
        .join("\n");

    const blob = new Blob(
        ["\uFEFF" + csvContent],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "PennyTrack_Transactions.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

});


// ===================================
// INITIALIZE APPLICATION
// ===================================

resetForm();
updateDashboard();
