const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const ENDPOINT = `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;

async function analyzeSymptoms(userInput) {
  const prompt = `
You are an AI triage assistant inside a pharmacy.

Your role:
- Analyze user symptoms
- Classify severity: LOW, MEDIUM or HIGH
- Recommend only TYPES/FAMILIES of OTC medication 
  (e.g. analgesics, antihistamines, anti-inflammatory drugs)
- DO NOT give prescription drugs
- DO NOT give dosage
- DO NOT diagnose diseases
- If symptoms are severe, clearly instruct user to speak immediately with pharmacist

Response format (STRICT):

Severity: LOW / MEDIUM / HIGH

Possible medication families:
- ...
- ...

Advice:
Short, clear, concise explanation (max 5 sentences).

User symptoms:
${userInput}
`;

  const body = {
    contents: [
      {
        parts: [{ text: prompt }]
      }
    ]
  };

  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    throw new Error("Gemini API error");
  }

  const data = await response.json();

  // Extragem doar textul generat
  const aiText =
    data?.candidates?.[0]?.content?.parts?.[0]?.text ||
    "AI could not generate a response.";

  return aiText;
}

module.exports = { analyzeSymptoms };
