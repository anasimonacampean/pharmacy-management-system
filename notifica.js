function notifyPharmacist(sessionId, userInput, aiResponse) {
  // Aici poți:
  // - salva în DB
  // - trimite prin WebSocket
  // - integra cu dashboard live

  console.log("===== PHARMACIST ALERT =====");
  console.log("Session:", sessionId);
  console.log("Client Input:", userInput);
  console.log("AI Response:", aiResponse);
  console.log("============================");
}

module.exports = { notifyPharmacist };
