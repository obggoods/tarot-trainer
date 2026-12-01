import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { rawMeaningsByCardId } from "../src/data/tarot/meanings/allMeanings";
import { questionTypes, validateTarotQuestions } from "../src/data/tarot/questionValidation";
import type { Orientation, TarotQuestion } from "../src/types/tarot";

dotenv.config({ path: ".env.local" });
dotenv.config();
const args = Object.fromEntries(process.argv.slice(2).map((arg) => arg.replace(/^--/, "").split("=", 2)));
const cardIds = (args.cards ?? "major_00_fool,major_01_magician,major_02_high_priestess,major_03_empress,major_04_emperor").split(",");
const orientations: Orientation[] = args.orientation ? [args.orientation as Orientation] : ["upright", "reversed"];
const count = Math.max(2, Number(args.count ?? 2));
const types = args.types ? args.types.split(",") : questionTypes.slice(0, 5);
const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) throw new Error("GEMINI_API_KEY is required in the local/server environment.");

const ai = new GoogleGenAI({ apiKey });
const output: TarotQuestion[] = [];
const parseErrors: string[] = [];
for (const cardId of cardIds) for (const orientation of orientations) {
  const meaning = rawMeaningsByCardId[cardId];
  if (!meaning) throw new Error(`Unknown card: ${cardId}`);
  const prompt = `Create ${count} Korean tarot practice questions for each requested type. Card id: ${cardId}. Orientation: ${orientation}. Traditional card data: ${JSON.stringify(meaning)}. Types: ${types.join(", ")}. Questions must fit the traditional meaning and orientation; never imply the answer; be answerable in a real reading; avoid paraphrase duplicates; give each type a distinct role; avoid abstract/overly broad wording; prioritize interpretation practice over prophecy. Return JSON only: {"questions":[{"question_type":"one requested type","question":"ends with ?","spread":"short Korean label","position":"specific Korean reading position","difficulty":"beginner|intermediate|advanced","category":"general|love|career|business|money|relationship","persona":{"age":"Korean age range","background":"brief Korean situation","concern":"brief Korean concern"}}]}.`;
  try {
    const text = await retry(() => ai.models.generateContent({ model: "gemini-3.5-flash", contents: prompt, config: { responseMimeType: "application/json" } }).then((response) => response.text ?? ""));
    const parsed = JSON.parse(text) as { questions?: Omit<TarotQuestion, "question_id" | "card_id" | "orientation" | "status" | "source">[] };
    if (!Array.isArray(parsed.questions)) throw new Error("missing questions array");
    output.push(...parsed.questions.map((item, index) => ({ ...item, question_id: `generated_${cardId}_${orientation}_${Date.now()}_${index}`, card_id: cardId, orientation, status: "draft", source: "generated" })));
  } catch (error) {
    parseErrors.push(`${cardId}/${orientation}: ${error instanceof Error ? error.message : String(error)}`);
  }
  await new Promise((resolve) => setTimeout(resolve, Number(args.delay ?? 1200)));
}
const errors = validateTarotQuestions(output);
const dir = join(process.cwd(), "src", "data", "tarot", "questions", "generated");
await mkdir(dir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
await writeFile(join(dir, `${stamp}.json`), JSON.stringify(output, null, 2));
if (parseErrors.length) await writeFile(join(dir, `${stamp}.errors.log`), parseErrors.join("\n"));
if (errors.length) throw new Error(`Validation failed:\n${errors.join("\n")}`);
console.log(`saved ${output.length} draft questions to generated/${stamp}.json`);

async function retry<T>(work: () => Promise<T>): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) try { return await work(); } catch (error) { lastError = error; await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1))); }
  throw lastError;
}
