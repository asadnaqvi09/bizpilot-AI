// Documents ka tool. AI sawal ke mutabiq uploaded documents (PDF/Excel) mein se kaam ke tukre dhoondta hai.
// orgId sirf token se aata hai, is liye ek business ke documents doosre ko nahi milte.

import { z } from 'zod';
import { searchDocuments } from '../../modules/rag/rag.service.js';

export const documentTools = [
  {
    name: 'search_documents',
    description:
      "Search the business's uploaded documents (PDF and Excel files such as policies, price lists, contracts, notes). " +
      'Use it when the question may be answered by a document rather than by sales, stock, purchase or customer data. ' +
      'Returns the most relevant passages with the document name and page or sheet. ' +
      'Write the query as a short, specific sentence or keywords in English or the language of the document.',
    permission: 'document:read',
    input: z.object({
      query: z.string().trim().min(2).max(300).describe('What to look for in the documents'),
      limit: z.number().int().min(1).max(6).default(4).describe('How many passages to return (1-6)'),
    }),
    async handler({ orgId }, { query, limit }) {
      const results = await searchDocuments({ orgId, query, limit });
      if (!results.length) {
        return { results: [], note: 'No matching passage found in the uploaded documents.' };
      }
      return {
        results: results.map((item) => ({
          source: `${item.filename} (${item.label})`, // jawab mein ye hawala dena hai
          text: item.text,
          relevance: item.score,
        })),
      };
    },
  },
];