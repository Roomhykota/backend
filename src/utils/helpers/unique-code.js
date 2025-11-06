function generateUniqueCode() {
  const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const randomCodeLength = 5; // Adjust the length as needed
  let randomCode = "";

  for (let i = 0; i < randomCodeLength; i++) {
    const randomIndex = Math.floor(Math.random() * characters.length);
    randomCode += characters[randomIndex];
  }

  // Append the current time in milliseconds to ensure uniqueness
  const timestamp = Date.now().toString(36); // Convert to base 36 for compactness

  return `${randomCode}${timestamp}`;
}
export { generateUniqueCode };
