// RTK Query ke cache tags. Jab data badalta hai (mutation), related tag invalidate hota hai
// aur us tag se jude saare queries khud dobara fetch ho jate hain. Naya module aaye to yahan tag add karo.

export const TAGS = {
  Category: 'Category',
  Product: 'Product',
  Supplier: 'Supplier',
  Customer: 'Customer',
  Inventory: 'Inventory',
  Sale: 'Sale',
  Purchase: 'Purchase',
  Dashboard: 'Dashboard',
  User: 'User',
  Organization: 'Organization',
  Audit: 'Audit',
  AiConversation: 'AiConversation',
  AiUsage: 'AiUsage',
  Document: 'Document',
  Anomaly: 'Anomaly',
  InvoiceScan: 'InvoiceScan',
};

// createApi ko ye list chahiye (tagTypes).
export const TAG_TYPES = Object.values(TAGS);
