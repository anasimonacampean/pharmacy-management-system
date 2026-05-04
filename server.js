const express = require("express");
const fs = require("fs");
const path = require("path");
const cors = require("cors");
const conturi = require("./conturi.json");
require("dotenv").config();
//* aici importam GoogleGenerativeAI, care va fi folosit pentru a-i cere lui Gemini sa ne genereze raspunsuri
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();
app.use(express.json());
app.use(cors());

const STOCK_FILE = path.join(__dirname, "stoc.json");
//* aici folosim API KEY ul pe care l-am creeat in google ai studio ca sa facem o 'sesiune' cu gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
//* aici declaram modelul de gemini pe care il vom folosi
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

// ====== FUNCȚII UTILE ======

function readStock() {
  const data = fs.readFileSync(STOCK_FILE);
  return JSON.parse(data);
}

function saveStock(stock) {
  fs.writeFileSync(STOCK_FILE, JSON.stringify(stock, null, 2));
}

// ====== API STOCK ======

app.get("/stock", (req, res) => {
  const stock = readStock();
  res.json(stock);
});

app.post("/stock", (req, res) => {
  const { name, price, stock } = req.body;

  let medicines = readStock();

  const newMedicine = {
    id: Date.now(),
    name,
    price,
    stock,
  };

  medicines.push(newMedicine);
  saveStock(medicines);

  res.json({ success: true, medicine: newMedicine });
});

app.delete("/stock/:id", (req, res) => {
  let medicines = readStock();
  medicines = medicines.filter((m) => m.id != req.params.id);
  saveStock(medicines);

  res.json({ success: true });
});

app.post("/valideaza-email", (req, res) => {
  const emailPrimit = req.body.email; // Ce a scris utilizatorul în HTML

  // Căutăm emailul
  const utilizatorGasit = conturi.find((cont) => cont.email === emailPrimit);

  if (utilizatorGasit) {
    // Răspundem cu succes și trimitem tipul contului
    res.json({ valid: true, tip: utilizatorGasit.tip });
  } else {
    // Răspundem că nu s-a găsit
    res.json({ valid: false });
  }
});

// ====== CĂUTARE FDA ======

//& asta este functia de cautare folosind api ul FDA
app.get("/search-fda", async (req, res) => {
  //& obtinem medicamentul cautat de farmacist
  const query = req.query.q;

  //& daca nu a cautat nimic returnam eroare (status 400->eroare)
  if (!query) {
    return res.status(400).json({ error: "Query missing" });
  }

  //& incercam sa obtinem de la API medicamente (maxim 5) care au numele brandului egal cu ce a cautat farmacistul
  try {
    const response = await fetch(
      `https://api.fda.gov/drug/label.json?search=openfda.brand_name:${query}&limit=5`,
    );

    //& extragem datele din raspuns
    const data = await response.json();

    //& filtram doar informatiile de care avem nevoie (APIul intoarce foarte multe informatii despre fiecare medicament si nu avem noveie de toate, pastram doar ceea de ce avem nevoie)
    const results = data.results.map((item) => ({
      brand_name: item.openfda?.brand_name?.[0] || "Unknown",
      manufacturer: item.openfda?.manufacturer_name?.[0] || "Unknown",
    }));

    //& returnam raspunsul
    res.json(results);
  } catch (error) {
    //& in caz ca apare o eroare, returnam ca a aparul o eroare (status 500 - eroare interna de server)
    res.status(500).json({ error: "FDA API error" });
  }
});

//* aceasta este functia care gestioneaza cererea unui raspuns ai
app.post("/chat", async (req, res) => {
  //* obtinem mesajul scris de client
  const { userMessage } = req.body;

  //* daca mesajul nu exista, returnam eroare
  if (!userMessage) {
    return res.status(400).json({ error: "User message is required." });
  }

  //* incercam sa obtinem un raspuns de la gemini, folosind functia analyzeSymptoms
  try {
    const aiResponse = await analyzeSymptoms(userMessage);

    //* daca primim un raspuns, returnam raspunsul
    res.json({
      success: true,
      response: aiResponse,
    });

    //* daca apare o eroare returnam eroare
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      response:
        "Sistemul AI nu este disponibil momentan. Vă rugăm să discutați direct cu farmacistul.",
    });
  }
});

//* aceasta este functia care se conecteaza la gemini si cere efectiv un raspuns
async function analyzeSymptoms(simptomeUtilizator) {
  //* acesta este promptul pe care il dam, niste indicatii generale, dar care contin si textul introdus de client
  const prompt = `Ești un asistent farmacist util. 
  Analizează următoarele simptome: "${simptomeUtilizator}". 
  Oferă o recomandare de FAMILIE de medicamente (ex: analgezice, antihistaminice, etc.) pentru a trata aceste simptome. 
  Răspunde scurt, în maximum 3 propoziții, și adaugă obligatoriu un avertisment că utilizatorul trebuie să consulte un medic.`;

  //* incercam sa cerem lui gemini sa genereze un raspuns bazat pe promptul de mai sus; daca ne returneaza, trimitem raspunsul inapoi
  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();

    //* daca apare o eroare, returnam eroarea
  } catch (error) {
    console.error("Eroare la Gemini:", error);
    throw new Error("AI-ul a întâmpinat o problemă.");
  }
}

const PORT = 3000;
app.listen(PORT, () => {
  console.log("Server running on port 3000");
});
