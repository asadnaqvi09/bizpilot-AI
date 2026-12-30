// Invoice scan ka kaam: file se data nikalna (Gemini), product/supplier milana, review ke liye save karna, aur insaan ke kehne par purchase banana.
// Asli file kabhi save nahi hoti (sirf memory mein padhi jati hai). Purchase sirf convert() mein, aur wahi purchasesService.create jo aam purchase banata hai
// (transaction: purchase + stock + cost + audit). AI kuch khud save nahi karta.

import { extractStructured } from '../../ai/llm/gemini.vision.js';
import { releaseRequest, recordUsage, reserveRequest } from '../../ai/usage/usage.service.js';
import { AppError } from '../../utils/AppError.js';
import { getPagination } from '../../utils/pagination.js';
import { recordAudit } from '../audit/audit.service.js';
import { Product } from '../products/product.model.js';
import { purchasesService } from '../purchases/purchases.service.js';
import { Supplier } from '../suppliers/supplier.model.js';
import { InvoiceScan } from './invoice.model.js';
import {
  INVOICE_PROMPT,
  INVOICE_SCHEMA,
  INVOICE_SYSTEM,
  matchProduct,
  matchSupplier,
  normalizeExtraction,
} from './invoice.parse.js';

// Naam ya mimetype par bharosa nahi: file ke pehle bytes se pehchante hain
export function sniffMimeType(buffer) {
  if (buffer.length > 4 && buffer.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf';
  if (buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (
    buffer.length > 7 &&
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return 'image/png';
  }
  if (
    buffer.length > 11 &&
    buffer.subarray(0, 4).toString('latin1') === 'RIFF' &&
    buffer.subarray(8, 12).toString('latin1') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

const view = (scan) => ({
  id: String(scan._id),
  status: scan.status,
  fileName: scan.fileName,
  supplierName: scan.supplierName,
  supplierId: scan.supplierId ? String(scan.supplierId) : null,
  invoiceNumber: scan.invoiceNumber,
  invoiceDate: scan.invoiceDate,
  extractedTotal: scan.extractedTotal,
  warnings: scan.warnings,
  purchaseId: scan.purchaseId ? String(scan.purchaseId) : null,
  items: scan.items.map((item) => ({
    description: item.description,
    quantity: item.quantity,
    unitCost: item.unitCost,
    lineTotal: item.lineTotal,
    productId: item.productId ? String(item.productId) : null,
    matchScore: item.matchScore,
  })),
  createdAt: scan.createdAt,
});

export async function createScan({ auth, file }) {
  if (!file) throw new AppError(400, 'Please choose a file');
  const mimeType = sniffMimeType(file.buffer);
  if (!mimeType) throw new AppError(415, 'Only PDF, JPG, PNG or WebP files are supported');

  const slot = await reserveRequest({ orgId: auth.orgId, userId: auth.userId });
  let result;
  try {
    result = await extractStructured({
      data: file.buffer,
      mimeType,
      system: INVOICE_SYSTEM,
      prompt: INVOICE_PROMPT,
      schema: INVOICE_SCHEMA,
    });
  } catch (error) {
    await releaseRequest({ orgId: auth.orgId, userId: auth.userId, day: slot.day });
    throw error;
  }
  await recordUsage({ orgId: auth.orgId, userId: auth.userId, feature: 'ocr', response: result, day: slot.day });

  const extraction = normalizeExtraction(result.json);
  if (extraction.notInvoice) throw new AppError(422, 'This file does not look like an invoice or bill.');

  const [products, suppliers] = await Promise.all([
    Product.find({ orgId: auth.orgId, isActive: true }).select('name sku').limit(5000).lean(),
    Supplier.find({ orgId: auth.orgId }).select('name').limit(2000).lean(),
  ]);
  const productList = products.map((product) => ({ id: String(product._id), name: product.name, sku: product.sku }));

  const items = extraction.items.map(({ flags, ...item }) => {
    const match = matchProduct(item.description, productList);
    return { ...item, productId: match.productId, matchScore: match.score, _flags: flags };
  });
  const warnings = [...extraction.warnings];
  items.forEach((item, index) => {
    for (const flag of item._flags) warnings.push(`Line ${index + 1}: ${flag}.`);
    delete item._flags;
  });
  const unmatched = items.filter((item) => !item.productId).length;
  if (unmatched) warnings.push(`${unmatched} line(s) could not be matched to a product. Please choose one.`);

  const scan = await InvoiceScan.create({
    orgId: auth.orgId,
    createdBy: auth.userId,
    fileName: String(file.originalname ?? '').slice(0, 200),
    supplierName: extraction.supplierName,
    supplierId: matchSupplier(
      extraction.supplierName,
      suppliers.map((supplier) => ({ id: String(supplier._id), name: supplier.name })),
    ),
    invoiceNumber: extraction.invoiceNumber,
    invoiceDate: extraction.invoiceDate,
    items,
    extractedTotal: extraction.extractedTotal,
    warnings,
    provider: result.provider,
    model: result.model,
  });

  await recordAudit({
    orgId: auth.orgId,
    userId: auth.userId,
    action: 'invoice.scan',
    entity: 'InvoiceScan',
    entityId: scan._id,
    metadata: { lines: items.length, unmatched },
  });
  return view(scan);
}

export async function listScans(auth, query) {
  const { page, limit, skip } = getPagination(query);
  const filter = { orgId: auth.orgId };
  const [rows, total] = await Promise.all([
    InvoiceScan.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    InvoiceScan.countDocuments(filter),
  ]);
  return { data: rows.map(view), pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

// Review page ke liye: scan + dropdown ke liye products/suppliers ki fehrist
export async function getScan(auth, id) {
  const scan = await InvoiceScan.findOne({ _id: id, orgId: auth.orgId }).lean();
  if (!scan) throw new AppError(404, 'Invoice scan not found');
  const [products, suppliers] = await Promise.all([
    Product.find({ orgId: auth.orgId, isActive: true }).select('name sku').sort({ name: 1 }).limit(2000).lean(),
    Supplier.find({ orgId: auth.orgId }).select('name').sort({ name: 1 }).limit(1000).lean(),
  ]);
  return {
    ...view(scan),
    lookups: {
      products: products.map((product) => ({ id: String(product._id), name: product.name, sku: product.sku })),
      suppliers: suppliers.map((supplier) => ({ id: String(supplier._id), name: supplier.name })),
    },
  };
}

export async function discardScan(auth, id) {
  const scan = await InvoiceScan.findOneAndUpdate(
    { _id: id, orgId: auth.orgId, status: 'review' },
    { $set: { status: 'discarded' } },
    { new: true },
  ).lean();
  if (!scan) throw new AppError(409, 'This scan is not waiting for review');
  await recordAudit({
    orgId: auth.orgId,
    userId: auth.userId,
    action: 'invoice.discard',
    entity: 'InvoiceScan',
    entityId: scan._id,
  });
  return view(scan);
}

// Insaan ne review kar ke jo final items diye (productId, quantity, unitCost), unse purchase banta hai.
export async function convertScan(auth, id, body) {
  // Pehle status 'converting' kar do: do dafa click ya do tab se ek hi invoice ki do purchases nahi banengi
  const scan = await InvoiceScan.findOneAndUpdate(
    { _id: id, orgId: auth.orgId, status: 'review' },
    { $set: { status: 'converting' } },
    { new: true },
  );
  if (!scan) throw new AppError(409, 'This scan is not waiting for review (already converted or discarded)');

  try {
    const notes = [
      body.notes,
      `From invoice scan${scan.invoiceNumber ? ` (invoice ${scan.invoiceNumber}` : ''}${scan.invoiceNumber && scan.invoiceDate ? `, ${scan.invoiceDate})` : scan.invoiceNumber ? ')' : ''}`,
    ]
      .filter(Boolean)
      .join(' - ')
      .slice(0, 1000);

    const purchase = await purchasesService.create(
      auth.orgId,
      { supplierId: body.supplierId, items: body.items, notes },
      auth.userId,
    );

    scan.status = 'converted';
    scan.purchaseId = purchase._id;
    scan.supplierId = body.supplierId ?? null;
    await scan.save();
    await recordAudit({
      orgId: auth.orgId,
      userId: auth.userId,
      action: 'invoice.convert',
      entity: 'InvoiceScan',
      entityId: scan._id,
      metadata: { purchaseId: String(purchase._id), total: purchase.total },
    });
    return { scan: view(scan), purchaseId: String(purchase._id) };
  } catch (error) {
    await InvoiceScan.updateOne({ _id: scan._id, status: 'converting' }, { $set: { status: 'review' } });
    throw error;
  }
}
