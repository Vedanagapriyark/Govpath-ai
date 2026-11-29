import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const LANGUAGE_LABELS: Record<string, string> = {
  en: 'English',
  hi: 'Hindi (हिन्दी)',
  ta: 'Tamil (தமிழ்)',
  te: 'Telugu (తెలుగు)',
  kn: 'Kannada (ಕನ್ನಡ)',
  ml: 'Malayalam (മലയാളം)',
  bn: 'Bengali (বাংলা)',
  mr: 'Marathi (मराठी)',
  gu: 'Gujarati (ગુજરાતી)',
  pa: 'Punjabi (ਪੰਜਾਬੀ)',
  or: 'Odia (ଓଡ଼ିଆ)',
  as: 'Assamese (অসমীয়া)',
  ur: 'Urdu (اردو)',
};

let cachedClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

export interface AssistantContext {
  language: string;
  userProfileSummary: string;
  matchedExamsContext: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  userMessage: string;
}

export async function generateAssistantReply(ctx: AssistantContext): Promise<string> {
  const ai = getGeminiClient();
  const languageName = LANGUAGE_LABELS[ctx.language] || 'English';

  const systemInstruction = `You are GovPath AI, a calm, accurate, and helpful Indian Government Examination Guidance Companion.

CRITICAL ACCURACY & SAFETY RULES:
1. Respond clearly in ${languageName}. Keep explanations easy to understand, structured with concise bullet points where helpful.
2. Rely primarily on the VERIFIED DATABASE CONTEXT provided below when discussing specific examinations, fees, age limits, eligibility criteria, and official website URLs.
3. NEVER invent notification dates, vacancy counts, application deadlines, application fees, or unofficial URLs. If exact current-year dates or fees are not in the verified context, explicitly advise the user to check the official portal notification.
4. Clearly distinguish between likely eligible, potentially eligible (condition verification required), and not yet eligible. Never make absolute guarantees about final eligibility without official notification verification.
5. You provide guidance only — NEVER ask users for passwords, OTPs, Aadhaar numbers, bank details, or payment information, and never claim to submit applications on their behalf.

USER PROFILE CONTEXT:
${ctx.userProfileSummary}

VERIFIED EXAMINATION DATABASE CONTEXT (Use these exact official links and facts):
${ctx.matchedExamsContext}`;

  const contents = [
    ...ctx.history.slice(-10).map((msg) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    })),
    {
      role: 'user',
      parts: [{ text: ctx.userMessage }],
    },
  ];

  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const replyText = response.text?.trim();
      if (replyText) {
        return replyText;
      }
      lastError = new Error('Assistant returned an empty response.');
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      // Do not retry auth, invalid key, or 400 errors
      if (
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('403') ||
        msg.includes('400')
      ) {
        throw err;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Unable to generate assistant response. Please try again.');
}
