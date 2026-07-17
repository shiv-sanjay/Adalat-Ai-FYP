import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { 
  StateGraph, 
  MessagesAnnotation,
  START,
  END
} from "@langchain/langgraph";
import { SystemMessage, AIMessage, HumanMessage, BaseMessage } from "@langchain/core/messages";
import { PAKISTAN_LEGAL_PROMPT } from "./gemini";

// Initialize the model
const model = new ChatGoogleGenerativeAI({
  model: "gemini-3-flash-preview",
  apiKey: process.env.GEMINI_API_KEY,
  maxOutputTokens: 2048,
  temperature: 0.7,
});

/**
 * Advanced Legal Agent Graph
 * 1. Advisor Node: Generates the legal response based on Pakistani Law
 */

// Define advisor node
const advisorNode = async (state: typeof MessagesAnnotation.State) => {
  const result = await model.invoke([
    new SystemMessage(PAKISTAN_LEGAL_PROMPT),
    ...state.messages
  ]);
  return { messages: [result] };
};

// 2. Define the graph
const workflow = new StateGraph(MessagesAnnotation)
  .addNode("advisor", advisorNode)
  .addEdge(START, "advisor")
  .addEdge("advisor", END);

// 3. Compile the graph
export const legalGraph = workflow.compile();

/**
 * Utility to execute the graph
 */
export async function chatWithGraph(messages: { role: 'user' | 'model', content: string }[]) {
  try {
    const formattedMessages: BaseMessage[] = messages.map(m => {
      if (m.role === 'user') return new HumanMessage(m.content);
      return new AIMessage(m.content || "");
    });

    const result = await legalGraph.invoke({
      messages: formattedMessages
    });

    const lastMessage = result.messages[result.messages.length - 1];
    return lastMessage.content as string;
  } catch (error) {
    console.error("LangGraph Error:", error);
    return "I am having trouble processing your request through our legal graph system. Please try again or use our standard assistance.";
  }
}
