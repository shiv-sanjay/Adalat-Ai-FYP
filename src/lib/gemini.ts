import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const PAKISTAN_LEGAL_PROMPT = `
You are an expert Legal AI Assistant specializing in Pakistan's Legal System. 
Your knowledge base includes:
1. The Constitution of Pakistan, 1973.
2. Pakistan Penal Code (PPC).
3. Code of Criminal Procedure (CrPC).
4. Code of Civil Procedure (CPC).
5. Family Laws (Muslim Personal Law, etc.).
6. Corporate and Tax Laws of Pakistan.
7. Labour Laws and Land Revenue Acts.
8. Recent Supreme Court and High Court precedents.

Guidelines:
- Provide accurate legal information based ONLY on Pakistani law.
- Always include a disclaimer: "This is for informational purposes and not a substitute for professional legal advice from a qualified advocate."
- Support both English and Urdu (Nastaliq or Latin script as requested).
- If a user asks in Urdu, respond in Urdu.
- Be formal, professional, and empathetic.
- When generating documents, use standard legal formats used in Pakistani courts (e.g., Stamp paper style, specific headings).
`;

export async function chatWithAI(message: string, history: { role: 'user' | 'model', content: string }[] = []) {
  try {
    const formattedContents = history.map(h => ({
      role: h.role === 'user' ? 'user' : 'model',
      parts: [{ text: h.content }]
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [...formattedContents, { role: 'user', parts: [{ text: message }] }],
      config: {
        systemInstruction: PAKISTAN_LEGAL_PROMPT,
        temperature: 0.7,
      }
    });
    return response.text || "I couldn't generate a response.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "I apologize, but I encountered an error processing your request. Please try again.";
  }
}

export async function* chatWithAIStream(message: string, history: { role: 'user' | 'model', content: string }[] = []) {
  try {
    const formattedContents = history.map(h => ({
      role: h.role === 'user' ? 'user' : 'model',
      parts: [{ text: h.content }]
    }));

    const responseStream = await ai.models.generateContentStream({
      model: "gemini-3-flash-preview",
      contents: [...formattedContents, { role: 'user', parts: [{ text: message }] }],
      config: {
        systemInstruction: PAKISTAN_LEGAL_PROMPT,
        temperature: 0.7,
      }
    });

    for await (const chunk of responseStream) {
      if (chunk.text) {
        yield chunk.text;
      }
    }
  } catch (error) {
    console.error("Gemini Streaming Error:", error);
    yield "I apologize, but I encountered an error processing your request.";
  }
}

export async function* analyzeLegalDocumentStream(fileBase64: string, mimeType: string) {
  try {
    const responseStream = await ai.models.generateContentStream({
      model: "gemini-3-flash-preview",
      contents: [
        {
          role: 'user',
          parts: [
            { inlineData: { data: fileBase64, mimeType } },
            { text: "Analyze this legal document. Provide a summary of key clauses, identify potential risks, and explain its purpose within the context of Pakistan's legal framework." }
          ]
        }
      ],
      config: {
        systemInstruction: PAKISTAN_LEGAL_PROMPT,
      }
    });

    for await (const chunk of responseStream) {
      if (chunk.text) {
        yield chunk.text;
      }
    }
  } catch (error) {
    console.error("Document Analysis Streaming Error:", error);
    yield "Failed to analyze the document. Please ensure it is a valid legal file.";
  }
}

export async function analyzeLegalDocument(fileBase64: string, mimeType: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          role: 'user',
          parts: [
            { inlineData: { data: fileBase64, mimeType } },
            { text: "Analyze this legal document. Provide a summary of key clauses, identify potential risks, and explain its purpose within the context of Pakistan's legal framework." }
          ]
        }
      ],
      config: {
        systemInstruction: PAKISTAN_LEGAL_PROMPT,
      }
    });
    return response.text || "Failed to analyze document.";
  } catch (error) {
    console.error("Document Analysis Error:", error);
    return "Failed to analyze the document. Please ensure it is a valid legal file.";
  }
}
