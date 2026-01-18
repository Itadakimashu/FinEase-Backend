const express = require("express");
const cors = require("cors");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
require("dotenv").config();

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
const uri = `mongodb+srv://${process.env.MONGODB_USER}:${process.env.MONGODB_PASSWORD}@${process.env.MONGODB_CLUSTER}/?appName=Cluster0`;
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
  connectTimeoutMS: 30000,
  socketTimeoutMS: 30000,
});

async function run() {
  try {
    await client.connect();

    const db = client.db("FinEaseDB");
    const transactionsCollection = db.collection("transactions");

    app.get("/transactions", async (req, res) => {
      const email = req.query.email;
      const sortBy = req.query.sortBy;
      if (email) {
        const transactions = await transactionsCollection
          .find({ email: email })
          .toArray();
        if (sortBy && sortBy === "date:asc") {
          transactions.sort((a, b) => new Date(b.date) - new Date(a.date));
        } else if (sortBy && sortBy === "date:desc") {
          transactions.sort((a, b) => new Date(a.date) - new Date(b.date));
        } else if (sortBy && sortBy === "amount:asc") {
          transactions.sort((a, b) => a.amount - b.amount);
        } else if (sortBy && sortBy === "amount:desc") {
          transactions.sort((a, b) => b.amount - a.amount);
        }
        return res.send(transactions);
      }
      res.send([]);
    });

    app.get("/transactions/:id", async (req, res) => {
      const id = req.params.id;
      const email = req.query.email;

      if (email) {
        const transaction = await transactionsCollection.findOne({
          _id: new ObjectId(id),
          email: email,
        });

        if (!transaction) {
          return res.status(404).send({ message: "Transaction not found." });
        }

        const allTransactions = await transactionsCollection
          .find({
            email: email,
            category: transaction.category,
            type: transaction.type,
          })
          .toArray();
        let totalfromCategory = 0;
        allTransactions.forEach((t) => {
          totalfromCategory += t.amount;
        });
        return res.send({ ...transaction, categoryTotal: totalfromCategory });
      }
      res.status(400).send({ message: "Email query parameter is required." });
    });

    app.post("/transactions", async (req, res) => {
      const newtransaction = req.body;
      const result = await transactionsCollection.insertOne(newtransaction);
      res.send(result);
    });

    app.patch("/transactions/:id", async (req, res) => {
      const id = req.params.id;
      const updatedData = req.body;
      const query = { _id: new ObjectId(id) };
      const update = {
        $set: {
          amount: updatedData.amount,
          category: updatedData.category,
          type: updatedData.type,
          description: updatedData.description,
          date: updatedData.date,
        },
      };
      const result = await transactionsCollection.updateOne(query, update);
      res.send(result);
    });

    app.delete("/transactions/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await transactionsCollection.deleteOne(query);
      res.send(result);
    });
  } finally {
  }
}
run().catch(console.dir);

app.listen(port, () => {
  console.log(`Server is running on port: ${port}`);
});
