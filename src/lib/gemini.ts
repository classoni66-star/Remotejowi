import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function callGemini(opts: {
  model?: 'gemini-2.5-pro' | 'gemini-2.5-flash' | 'gemini-2.5-flash-lite';
  system?: string;
  user: string | { inlineData: { data: string; mimeType: string } }[];
  json?: boolean;
  searchGrounding?: boolean;
}) {
  const model = genAI.getGenerativeModel({
    model: opts.model || 'gemini-2.5-flash',
    generationConfig: opts.json ? { responseMimeType: 'application/json' } : undefined,
    systemInstruction: opts.system,
  });
  const result = await model.generateContent(opts.user as any);
  return result.response.text();
}
