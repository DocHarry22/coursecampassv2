// Store only catalogue topics, never an account identifier or a free-text query.
const topics = [
  "Accounting", "Agricultural Sciences", "Business Studies", "Economics", "Mathematics", "Mathematical Literacy",
  "Geography", "History", "Physical Sciences", "Life Sciences", "Tourism", "English", "Afrikaans", "Setswana",
  "isiZulu", "isiXhosa", "Sepedi", "Sesotho", "Tshivenda", "siSwati", "isiNdebele", "Xitsonga",
  "Engineering", "Computer Applications Technology", "Information Technology", "TVET", "NSFAS", "Prospectus",
  "Bursary", "Exam papers", "Memorandum", "Study guide", "Workbook",
];

export function searchTopic(text: string) {
  const normalized = text.trim().toLowerCase();
  return topics.find((topic) => topic.toLowerCase() === normalized);
}
