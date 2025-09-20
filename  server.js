require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const app = express();
const port = 3000;

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => {
    console.log('Connected to MongoDB');
}).catch(err => {
    console.error('Could not connect to MongoDB', err);
});

// Define Schemas
const customerSchema = new mongoose.Schema({
    id: Number,
    name: String,
    balance: Number
});

const bankerSchema = new mongoose.Schema({
    id: Number,
    name: String,
    role: String
});

const transactionSchema = new mongoose.Schema({
    id: Number,
    timestamp: Date,
    type: String,
    amount: Number,
    customerId: Number,
    bankerId: Number
});

const noteSchema = new mongoose.Schema({
    id: Number,
    timestamp: Date,
    customerId: Number,
    bankerId: Number,
    text: String
});

const Customer = mongoose.model('Customer', customerSchema);
const Banker = mongoose.model('Banker', bankerSchema);
const Transaction = mongoose.model('Transaction', transactionSchema);
const Note = mongoose.model('Note', noteSchema);

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, '')));

// API Endpoints
app.get('/api/customers', async (req, res) => {
    const customers = await Customer.find();
    res.json(customers);
});

app.get('/api/bankers', async (req, res) => {
    const bankers = await Banker.find();
    res.json(bankers);
});

app.post('/api/transactions', async (req, res) => {
    const newTransaction = new Transaction(req.body);
    await newTransaction.save();
    res.status(201).json(newTransaction);
});

app.post('/api/notes', async (req, res) => {
    const newNote = new Note(req.body);
    await newNote.save();
    res.status(201).json(newNote);
});

// Backup and Restore Endpoints
app.get('/api/backup', async (req, res) => {
    const customers = await Customer.find().lean();
    const bankers = await Banker.find().lean();
    const transactions = await Transaction.find().lean();
    const notes = await Note.find().lean();
    const backupData = { customers, bankers, transactions, notes };
    res.json(backupData);
});

app.post('/api/restore', async (req, res) => {
    const importedData = req.body;
    try {
        await Customer.deleteMany({});
        await Banker.deleteMany({});
        await Transaction.deleteMany({});
        await Note.deleteMany({});

        await Customer.insertMany(importedData.customers);
        await Banker.insertMany(importedData.bankers);
        await Transaction.insertMany(importedData.transactions);
        if (importedData.notes) {
            await Note.insertMany(importedData.notes);
        }

        res.status(200).send('Database restored successfully');
    } catch (error) {
        console.error('Restore failed:', error);
        res.status(500).send('Failed to restore database');
    }
});

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});