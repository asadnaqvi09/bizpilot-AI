// AI ne jawab banane ke liye kaun se tools chalaye, unke naam user ko saaf lafzon mein dikhane ke liye.

const LABELS = {
  get_low_stock_products: 'Low stock',
  search_products: 'Products',
  get_inventory_summary: 'Inventory',
  get_unsold_products: 'Unsold products',
  get_sales_summary: 'Sales',
  get_top_products: 'Top products',
  get_recent_sales: 'Recent sales',
  get_purchases_summary: 'Purchases',
  get_recent_purchases: 'Recent purchases',
  search_customers: 'Customers',
  get_top_customers: 'Top customers',
  get_customer_summary: 'Customer summary',
  search_documents: 'Documents',
};

export function toolLabel(name) {
  return LABELS[name] ?? String(name).replace(/^get_/, '').replace(/_/g, ' ');
}
