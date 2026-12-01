import generatedQuestions from "../src/data/tarot/questions/generated.json";
import { validateTarotQuestions } from "../src/data/tarot/questionValidation";
import type { TarotQuestion } from "../src/types/tarot";

const errors = validateTarotQuestions(generatedQuestions as TarotQuestion[]);
if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else {
  const questions = generatedQuestions as TarotQuestion[];
  console.log(`valid: ${questions.length} total, ${questions.filter((item) => item.status === "draft").length} draft, ${questions.filter((item) => item.status === "approved").length} approved`);
}
