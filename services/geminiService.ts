
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateSynopsis = async (mangaTitle: string) => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Escreva uma sinopse cativante em português para o mangá chamado "${mangaTitle}". Limite a 3 parágrafos curtos.`,
    });
    return response.text || "Não foi possível gerar a sinopse.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Erro ao gerar sinopse automática.";
  }
};
