// Purani sales (jin ke items mein cost ka snapshot nahi) mein costPrice bharta hai. Ek dafa chalayein:
//   server folder se:   npm run backfill:costs -- --dry     (sirf dikhata hai, kuch nahi badalta)
//                       npm run backfill:costs              (asli update)
// Cost = product ki MAUJOODA costPrice, aur items "estimated" nishan hote hain (kyunke sale ke waqt ki asli cost maloom nahi).
// Dobara chalane se koi nuqsan nahi: jo items pehle se bhare hain unhein haath nahi lagata. .env ko ye script khud nahi kholti;
// connection config/env.js se aata hai (jaise server chalta hai).

import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { Product } from '../src/modules/products/product.model.js';
import { Sale } from '../src/modules/sales/sale.model.js';

const DRY_RUN = process.argv.includes('--dry');
const BATCH = 500;

async function main() {
  await connectDatabase();

  // Raw collection: validation/defaults beech mein na aayen, aur sirf wo sales jin mein koi item bina costEstimated ke ho
  const filter = { items: { $elemMatch: { costEstimated: { $exists: false } } } };
  const total = await Sale.collection.countDocuments(filter);
  console.log(`${total} sales need a cost snapshot${DRY_RUN ? ' (dry run: nothing will be changed)' : ''}`);

  const costs = new Map(); // productId -> maujooda costPrice (baar baar query na ho)
  let updated = 0;
  let items = 0;
  let ops = [];

  const flush = async () => {
    if (ops.length && !DRY_RUN) await Sale.collection.bulkWrite(ops, { ordered: false });
    updated += ops.length;
    ops = [];
  };

  for await (const sale of Sale.collection.find(filter, { projection: { items: 1 } })) {
    const missing = sale.items.filter((item) => item.costEstimated === undefined).map((item) => String(item.productId));
    const unknown = missing.filter((id) => !costs.has(id));
    if (unknown.length) {
      const products = await Product.collection
        .find({ _id: { $in: unknown.map((id) => new mongoose.Types.ObjectId(id)) } }, { projection: { costPrice: 1 } })
        .toArray();
      for (const product of products) costs.set(String(product._id), product.costPrice ?? 0);
      for (const id of unknown) if (!costs.has(id)) costs.set(id, 0); // product delete ho chuka: cost 0
    }

    const newItems = sale.items.map((item) => {
      if (item.costEstimated !== undefined) return item;
      items += 1;
      return { ...item, costPrice: costs.get(String(item.productId)) ?? 0, costEstimated: true };
    });
    ops.push({ updateOne: { filter: { _id: sale._id }, update: { $set: { items: newItems } } } });
    if (ops.length >= BATCH) await flush();
  }
  await flush();

  console.log(`${DRY_RUN ? 'Would update' : 'Updated'} ${updated} sales (${items} items), all marked as estimated.`);
}

main()
  .catch((error) => {
    console.error('Backfill failed:', error.message);
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
